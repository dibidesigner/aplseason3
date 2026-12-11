import "server-only";

import { randomUUID } from "node:crypto";
import type { User } from "@/features/user-management/types/user.types";
import type { Team, TeamMembership } from "@/features/team-management/types/team.types";
import type { PlayerAvailability } from "@/features/player-management/types/player.types";
import type { PlayerRole } from "@/features/player-management/types/player.types";
import { DuplicateJerseyNumberError, DuplicatePlayerMembershipError, PlayerNotFoundError, PlayerTransferRequiredError, PlayerTransitionError, PlayerMembershipNotFoundError } from "@/server/errors/playerErrors";
import { TeamNotFoundError, TeamTransitionError } from "@/server/errors/teamErrors";
import { readDevelopmentUserStore, updateDevelopmentUserStore, type DevelopmentUserStore } from "@/server/repositories/developmentUserStore";

type StoredTeam = Team & { deletedAt: string | null };

export async function getTeamSquad(teamId: string) {
  return readDevelopmentUserStore((store) => {
    const team = store.teams.find((record) => record.id === teamId && record.deletedAt === null);
    if (!team) throw new TeamNotFoundError();
    return { memberships: store.teamMemberships.filter((membership) => membership.teamId === teamId).map((membership) => {
      const player = store.players.find((record) => record.id === membership.playerId);
      return { ...membership, player: player ? { id: player.id, fullName: player.fullName, displayName: player.displayName, playerCode: player.playerCode, profileImage: player.profileImage, battingStyle: player.battingStyle, bowlingStyle: player.bowlingStyle } : null };
    }), playerDirectoryAvailable: true as const };
  });
}

export async function getAvailablePlayersForTournament(tournamentId: string, search = "", role: PlayerRole | "ALL" = "ALL") {
  return readDevelopmentUserStore((store) => {
    const tournament = store.tournaments.find((item) => item.id === tournamentId && item.deletedAt === null);
    if (!tournament) throw new PlayerTransitionError("Select an existing tournament.");
    const normalizedSearch = search.toLocaleLowerCase();
    return store.players.filter((player) => player.deletedAt === null && player.playerStatus === "ACTIVE"
      && (role === "ALL" || player.playerRole === role)
      && (!normalizedSearch || `${player.fullName} ${player.displayName} ${player.playerCode}`.toLocaleLowerCase().includes(normalizedSearch)))
      .map((player) => {
        const current = store.teamMemberships.find((membership) => membership.playerId === player.id && membership.tournamentId === tournamentId && membership.membershipStatus === "ACTIVE");
        const currentTeam = current ? store.teams.find((team) => team.id === current.teamId) : undefined;
        return { id: player.id, fullName: player.fullName, displayName: player.displayName, playerCode: player.playerCode, profileImage: player.profileImage, playerRole: player.playerRole, battingStyle: player.battingStyle, bowlingStyle: player.bowlingStyle, currentTeamId: current?.teamId ?? null, currentTeamName: currentTeam?.teamName ?? null };
      });
  });
}

export interface MembershipAssignmentInput extends Pick<TeamMembership, "playerId" | "jerseyNumber" | "playingRole"> {
  tournamentId?: string; availability?: PlayerAvailability; transferFromTeamId?: string;
}

export async function assignPlayerToTeam(teamId: string, input: MembershipAssignmentInput, actor: User) {
  return updateDevelopmentUserStore((store) => {
    const team = store.teams.find((record) => record.id === teamId && record.deletedAt === null);
    if (!team) throw new TeamNotFoundError();
    if (input.tournamentId && input.tournamentId !== team.tournamentId) throw new TeamTransitionError("The selected team does not belong to the selected tournament.");
    if (team.teamStatus !== "ACTIVE") throw new PlayerTransitionError("Players can only join an active team.");
    const tournament = store.tournaments.find((record) => record.id === team.tournamentId && record.deletedAt === null);
    if (!tournament || tournament.archivedAt || !["DRAFT", "UPCOMING", "ACTIVE"].includes(tournament.tournamentStatus)) throw new PlayerTransitionError("This tournament is not accepting player registrations.");
    const player = store.players.find((record) => record.id === input.playerId && record.deletedAt === null && record.playerStatus === "ACTIVE");
    if (!player) throw new PlayerNotFoundError();

    const existingTournamentMemberships = store.teamMemberships.filter((entry) => entry.playerId === player.id && entry.tournamentId === team.tournamentId);
    const currentActive = existingTournamentMemberships.find((entry) => entry.membershipStatus === "ACTIVE");
    const rejoiningSameTeam = existingTournamentMemberships.find((entry) => entry.teamId === team.id);
    if (currentActive?.teamId === team.id) throw new DuplicatePlayerMembershipError();
    if (currentActive && input.transferFromTeamId !== currentActive.teamId) throw new PlayerTransferRequiredError(store.teams.find((record) => record.id === currentActive.teamId)?.teamName ?? "another team");
    if (input.transferFromTeamId && (!currentActive || currentActive.teamId !== input.transferFromTeamId || currentActive.teamId === team.id)) throw new PlayerTransitionError("The source team does not have this player's active membership in the selected tournament.");
    if (store.teamMemberships.some((entry) => entry.teamId === team.id && entry.tournamentId === team.tournamentId && entry.jerseyNumber === input.jerseyNumber && entry.membershipStatus === "ACTIVE" && entry.playerId !== player.id)) throw new DuplicateJerseyNumberError();

    const now = new Date().toISOString();
    if (currentActive) {
      currentActive.membershipStatus = "RELEASED"; currentActive.updatedAt = now;
      const sourceTeam = store.teams.find((record) => record.id === currentActive.teamId);
      if (sourceTeam) {
        if (sourceTeam.teamCaptainId === player.id) sourceTeam.teamCaptainId = null;
        if (sourceTeam.teamViceCaptainId === player.id) sourceTeam.teamViceCaptainId = null;
        sourceTeam.updatedAt = now;
        addActivity(store, actor, sourceTeam, "MEMBERSHIP_TRANSFERRED");
      }
    }
    let membership: TeamMembership;
    if (rejoiningSameTeam) {
      rejoiningSameTeam.jerseyNumber = input.jerseyNumber; rejoiningSameTeam.playingRole = input.playingRole;
      rejoiningSameTeam.membershipStatus = "ACTIVE"; rejoiningSameTeam.availability = input.availability ?? "AVAILABLE";
      rejoiningSameTeam.joinedAt = now; rejoiningSameTeam.updatedAt = now; membership = rejoiningSameTeam;
    } else {
      membership = { id: randomUUID(), playerId: player.id, teamId: team.id, tournamentId: team.tournamentId, jerseyNumber: input.jerseyNumber, playingRole: input.playingRole, membershipStatus: "ACTIVE", availability: input.availability ?? "AVAILABLE", joinedAt: now, createdAt: now, updatedAt: now };
      store.teamMemberships.push(membership);
    }
    addActivity(store, actor, team, currentActive ? "MEMBERSHIP_TRANSFERRED" : "MEMBERSHIP_ASSIGNED");
    return membership;
  });
}

export async function updatePlayerMembership(teamId: string, membershipId: string, changes: Partial<Pick<TeamMembership, "jerseyNumber" | "playingRole" | "availability">>, actor: User) {
  return updateDevelopmentUserStore((store) => {
    const membership = store.teamMemberships.find((entry) => entry.id === membershipId && entry.teamId === teamId && entry.membershipStatus === "ACTIVE");
    if (!membership) throw new PlayerMembershipNotFoundError();
    if (changes.jerseyNumber !== undefined && store.teamMemberships.some((entry) => entry.teamId === teamId && entry.tournamentId === membership.tournamentId && entry.membershipStatus === "ACTIVE" && entry.playerId !== membership.playerId && entry.jerseyNumber === changes.jerseyNumber)) throw new DuplicateJerseyNumberError();
    Object.assign(membership, changes, { updatedAt: new Date().toISOString() });
    const team = store.teams.find((entry) => entry.id === teamId); if (team) addActivity(store, actor, team, "MEMBERSHIP_UPDATED");
    return membership;
  });
}

export async function releasePlayerFromTeam(teamId: string, membershipId: string, actor: User) {
  return updateDevelopmentUserStore((store) => {
    const membership = store.teamMemberships.find((entry) => entry.id === membershipId && entry.teamId === teamId && entry.membershipStatus === "ACTIVE");
    if (!membership) throw new PlayerMembershipNotFoundError();
    const team = store.teams.find((entry) => entry.id === teamId);
    if (team) {
      if (team.teamCaptainId === membership.playerId) team.teamCaptainId = null;
      if (team.teamViceCaptainId === membership.playerId) team.teamViceCaptainId = null;
      team.updatedAt = new Date().toISOString(); addActivity(store, actor, team, "MEMBERSHIP_RELEASED");
    }
    membership.membershipStatus = "RELEASED"; membership.updatedAt = new Date().toISOString(); return membership;
  });
}

export async function setTeamLeadership(teamId: string, captainId: string | null, viceCaptainId: string | null, actor: User): Promise<Team> {
  return updateDevelopmentUserStore((store) => {
    const team = store.teams.find((record) => record.id === teamId && record.deletedAt === null);
    if (!team) throw new TeamNotFoundError();
    assertLeadershipMembers(store.teamMemberships, store.players, team, captainId, viceCaptainId);
    team.teamCaptainId = captainId; team.teamViceCaptainId = viceCaptainId; team.updatedAt = new Date().toISOString();
    addActivity(store, actor, team, "LEADERSHIP_UPDATED"); return toTeam(team);
  });
}

export async function assignTeamCaptain(teamId: string, captainId: string | null, actor: User) {
  const team = await readDevelopmentUserStore((store) => store.teams.find((record) => record.id === teamId && record.deletedAt === null));
  if (!team) throw new TeamNotFoundError();
  return setTeamLeadership(teamId, captainId, team.teamViceCaptainId, actor);
}
export async function assignTeamViceCaptain(teamId: string, viceCaptainId: string | null, actor: User) {
  const team = await readDevelopmentUserStore((store) => store.teams.find((record) => record.id === teamId && record.deletedAt === null));
  if (!team) throw new TeamNotFoundError();
  return setTeamLeadership(teamId, team.teamCaptainId, viceCaptainId, actor);
}
export function updatePlayerJerseyNumber(teamId: string, membershipId: string, jerseyNumber: number, actor: User) { return updatePlayerMembership(teamId, membershipId, { jerseyNumber }, actor); }

export interface TeamMembershipRepositoryContract {
  getTeamSquad: typeof getTeamSquad;
  getAvailablePlayersForTournament: typeof getAvailablePlayersForTournament;
  assignPlayerToTeam: typeof assignPlayerToTeam;
  updatePlayerMembership: typeof updatePlayerMembership;
  releasePlayerFromTeam: typeof releasePlayerFromTeam;
  assignTeamCaptain: typeof assignTeamCaptain;
  assignTeamViceCaptain: typeof assignTeamViceCaptain;
  updatePlayerJerseyNumber: typeof updatePlayerJerseyNumber;
}

export const developmentTeamMembershipRepository: TeamMembershipRepositoryContract = { getTeamSquad, getAvailablePlayersForTournament, assignPlayerToTeam, updatePlayerMembership, releasePlayerFromTeam, assignTeamCaptain, assignTeamViceCaptain, updatePlayerJerseyNumber };

function assertLeadershipMembers(memberships: TeamMembership[], players: DevelopmentUserStore["players"], team: Team, captainId: string | null, viceId: string | null) {
  if (captainId && captainId === viceId) throw new TeamTransitionError("Captain and vice-captain must be different players.");
  if (captainId && !memberships.some((entry) => entry.teamId === team.id && entry.playerId === captainId && entry.membershipStatus === "ACTIVE")) throw new TeamTransitionError("Captain must be a player in this team's active squad.");
  if (viceId && !memberships.some((entry) => entry.teamId === team.id && entry.playerId === viceId && entry.membershipStatus === "ACTIVE")) throw new TeamTransitionError("Vice-captain must be a player in this team's active squad.");
  if (captainId && !players.some((player) => player.id === captainId && player.deletedAt === null && player.playerStatus === "ACTIVE")) throw new TeamTransitionError("Captain must have an active player profile.");
  if (viceId && !players.some((player) => player.id === viceId && player.deletedAt === null && player.playerStatus === "ACTIVE")) throw new TeamTransitionError("Vice-captain must have an active player profile.");
}
function addActivity(store: DevelopmentUserStore, actor: User, team: Team, action: "MEMBERSHIP_ASSIGNED" | "MEMBERSHIP_UPDATED" | "MEMBERSHIP_RELEASED" | "MEMBERSHIP_TRANSFERRED" | "LEADERSHIP_UPDATED") {
  store.teamActivityLog.push({ id: randomUUID(), action, teamId: team.id, teamName: team.teamName, tournamentId: team.tournamentId, performedById: actor.id, performedByName: actor.fullName, timestamp: new Date().toISOString() });
}
function toTeam({ deletedAt: _deletedAt, ...team }: StoredTeam): Team { void _deletedAt; return team; }
