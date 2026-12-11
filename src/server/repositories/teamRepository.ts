import "server-only";

import { randomUUID } from "node:crypto";
import type { User } from "@/features/user-management/types/user.types";
import type { Team, TeamListFilters, TeamListResult, TeamMembership } from "@/features/team-management/types/team.types";
import type { CreateTeamInput, UpdateTeamInput } from "@/features/team-management/validations/team.validation";
import { DuplicateTeamError, TeamHasDependenciesError, TeamNotFoundError, TeamTransitionError } from "@/server/errors/teamErrors";
import { getTeamDependencyCounts } from "@/server/repositories/teamDependencyRepository";
import { readDevelopmentUserStore, updateDevelopmentUserStore, type DevelopmentUserStore } from "@/server/repositories/developmentUserStore";

type StoredTeam = Team & { deletedAt: string | null };

function addActivity(store: DevelopmentUserStore, actor: User, team: Team, action: "TEAM_CREATED" | "TEAM_UPDATED" | "TEAM_STATUS_CHANGED" | "TEAM_DELETED" | "MEMBERSHIP_ASSIGNED" | "MEMBERSHIP_UPDATED" | "MEMBERSHIP_RELEASED" | "LEADERSHIP_UPDATED") {
  store.teamActivityLog.push({ id: randomUUID(), action, teamId: team.id, teamName: team.teamName, tournamentId: team.tournamentId, performedById: actor.id, performedByName: actor.fullName, timestamp: new Date().toISOString() });
}

export async function getAllTeams(filters: TeamListFilters): Promise<TeamListResult> {
  return readDevelopmentUserStore((store) => {
    const all = store.teams.filter((team) => team.deletedAt === null);
    const term = filters.search.toLocaleLowerCase();
    const filtered = all.filter((team) => {
      const tournament = store.tournaments.find((record) => record.id === team.tournamentId);
      return (!term || `${team.teamName} ${team.shortName} ${team.teamCode} ${tournament?.tournamentName ?? ""}`.toLocaleLowerCase().includes(term))
        && (!filters.tournamentId || team.tournamentId === filters.tournamentId)
        && (filters.status === "ALL" || team.teamStatus === filters.status);
    });
    filtered.sort((a, b) => {
      const first = a[filters.sortBy]; const second = b[filters.sortBy];
      const compare = String(first).localeCompare(String(second), undefined, { sensitivity: "base" });
      return filters.sortOrder === "asc" ? compare : -compare;
    });
    const totalTeams = filtered.length;
    const teams = filtered.slice((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize).map((team) => {
      const playerCount = store.teamMemberships.filter((membership) => membership.teamId === team.id && membership.membershipStatus === "ACTIVE").length;
      return { ...toTeam(team), tournamentName: store.tournaments.find((record) => record.id === team.tournamentId)?.tournamentName ?? "Tournament unavailable", captainName: team.teamCaptainId ? store.players.find((player) => player.id === team.teamCaptainId)?.displayName ?? "Player profile unavailable" : null, playerCount };
    });
    return { teams, pagination: { page: filters.page, pageSize: filters.pageSize, totalTeams, totalPages: Math.max(1, Math.ceil(totalTeams / filters.pageSize)) }, statistics: {
      totalTeams: all.length, activeTeams: all.filter((team) => team.teamStatus === "ACTIVE").length,
      inactiveTeams: all.filter((team) => team.teamStatus === "INACTIVE").length,
      totalPlayers: store.teamMemberships.filter((membership) => membership.membershipStatus === "ACTIVE" && all.some((team) => team.id === membership.teamId)).length,
    } };
  });
}

export async function getTeamById(teamId: string): Promise<Team | null> {
  return readDevelopmentUserStore((store) => {
    const team = store.teams.find((record) => record.id === teamId && record.deletedAt === null);
    return team ? toTeam(team) : null;
  });
}

export async function getPublicTeams() {
  return readDevelopmentUserStore((store) => store.teams.filter((team) => team.deletedAt === null && team.teamStatus === "ACTIVE").flatMap((team) => {
    const tournament = store.tournaments.find((record) => record.id === team.tournamentId && record.deletedAt === null && record.visibility === "PUBLIC" && ["UPCOMING", "ACTIVE", "COMPLETED"].includes(record.tournamentStatus));
    return tournament ? [{ id: team.id, tournamentId: team.tournamentId, tournamentName: tournament.tournamentName, teamName: team.teamName, shortName: team.shortName, teamCode: team.teamCode, teamLogo: team.teamLogo, teamDescription: team.teamDescription, homeVenue: team.homeVenue, jerseyPrimaryColor: team.jerseyPrimaryColor, jerseySecondaryColor: team.jerseySecondaryColor, createdAt: team.createdAt }] : [];
  }));
}

export async function getPublicTeamById(teamId: string) {
  const teams = await getPublicTeams();
  return teams.find((team) => team.id === teamId) ?? null;
}

export async function createTeam(input: CreateTeamInput, actor: User): Promise<Team> {
  return updateDevelopmentUserStore((store) => {
    if (input.teamCaptainId || input.teamViceCaptainId) throw new TeamTransitionError("Create the team without leadership, register active squad members, then assign captain and vice-captain.");
    assertTournamentEligible(store.tournaments, input.tournamentId);
    assertUniqueTeam(store.teams, input, undefined);
    const now = new Date().toISOString();
    const team: StoredTeam = { ...input, teamCode: input.teamCode.toUpperCase(), id: randomUUID(), createdAt: now, updatedAt: now, deletedAt: null };
    store.teams.push(team); addActivity(store, actor, team, "TEAM_CREATED"); return toTeam(team);
  });
}

export async function updateTeam(teamId: string, input: UpdateTeamInput, actor: User): Promise<Team> {
  return updateDevelopmentUserStore((store) => {
    const team = requireTeam(store.teams, teamId);
    const changes = { ...input, teamCode: input.teamCode?.toUpperCase() ?? team.teamCode };
    const tournamentId = changes.tournamentId ?? team.tournamentId;
    if (tournamentId !== team.tournamentId && store.teamMemberships.some((membership) => membership.teamId === teamId)) throw new TeamTransitionError("A team with membership history cannot be moved to another tournament.");
    if (tournamentId !== team.tournamentId) assertTournamentEligible(store.tournaments, tournamentId);
    else if (!store.tournaments.some((tournament) => tournament.id === tournamentId && tournament.deletedAt === null)) throw new TeamTransitionError("The team's tournament no longer exists.");
    assertUniqueTeam(store.teams, { ...team, ...changes, tournamentId }, teamId);
    if (changes.teamCaptainId !== undefined || changes.teamViceCaptainId !== undefined) {
      const captainId = changes.teamCaptainId === undefined ? team.teamCaptainId : changes.teamCaptainId;
      const viceId = changes.teamViceCaptainId === undefined ? team.teamViceCaptainId : changes.teamViceCaptainId;
      assertLeadershipMembers(store.teamMemberships, store.players, team, captainId, viceId);
    }
    Object.assign(team, changes, { updatedAt: new Date().toISOString() }); addActivity(store, actor, team, "TEAM_UPDATED"); return toTeam(team);
  });
}

export async function changeTeamStatus(teamId: string, teamStatus: Team["teamStatus"], actor: User): Promise<Team> {
  return updateDevelopmentUserStore((store) => {
    const team = requireTeam(store.teams, teamId);
    if (team.teamStatus === teamStatus) throw new TeamTransitionError(`Team is already ${teamStatus.toLowerCase()}.`);
    team.teamStatus = teamStatus; team.updatedAt = new Date().toISOString(); addActivity(store, actor, team, "TEAM_STATUS_CHANGED"); return toTeam(team);
  });
}

export async function deleteTeam(teamId: string, actor: User): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const team = requireTeam(store.teams, teamId);
    const playerCount = store.teamMemberships.filter((membership) => membership.teamId === teamId).length;
    const matchCount = getTeamDependencyCounts(teamId).matches;
    if (playerCount || matchCount) throw new TeamHasDependenciesError(playerCount, matchCount);
    team.deletedAt = new Date().toISOString(); team.updatedAt = team.deletedAt; addActivity(store, actor, team, "TEAM_DELETED");
  });
}

export interface TeamRepositoryContract {
  getAllTeams: typeof getAllTeams; getTeamById: typeof getTeamById; getPublicTeams: typeof getPublicTeams;
  getPublicTeamById: typeof getPublicTeamById; createTeam: typeof createTeam; updateTeam: typeof updateTeam;
  deleteTeam: typeof deleteTeam; changeTeamStatus: typeof changeTeamStatus;
}
export const developmentTeamRepository: TeamRepositoryContract = { getAllTeams, getTeamById, getPublicTeams, getPublicTeamById, createTeam, updateTeam, deleteTeam, changeTeamStatus };

function assertLeadershipMembers(memberships: TeamMembership[], players: DevelopmentUserStore["players"], team: Team, captainId: string | null, viceId: string | null) {
  if (captainId && !memberships.some((item) => item.teamId === team.id && item.playerId === captainId && item.membershipStatus === "ACTIVE")) throw new TeamTransitionError("Captain must be a player in this team's active squad.");
  if (viceId && !memberships.some((item) => item.teamId === team.id && item.playerId === viceId && item.membershipStatus === "ACTIVE")) throw new TeamTransitionError("Vice-captain must be a player in this team's active squad.");
  if (captainId && !players.some((player) => player.id === captainId && player.deletedAt === null && player.playerStatus === "ACTIVE")) throw new TeamTransitionError("Captain must have an active player profile.");
  if (viceId && !players.some((player) => player.id === viceId && player.deletedAt === null && player.playerStatus === "ACTIVE")) throw new TeamTransitionError("Vice-captain must have an active player profile.");
  if (captainId && captainId === viceId) throw new TeamTransitionError("Captain and vice-captain must be different players.");
}
function assertUniqueTeam(teams: StoredTeam[], candidate: Pick<Team, "tournamentId" | "teamName" | "teamCode">, excludedId?: string) {
  if (teams.some((team) => team.deletedAt === null && team.id !== excludedId && team.tournamentId === candidate.tournamentId && team.teamName.toLowerCase() === candidate.teamName.trim().toLowerCase())) throw new DuplicateTeamError("teamName");
  if (teams.some((team) => team.deletedAt === null && team.id !== excludedId && team.tournamentId === candidate.tournamentId && team.teamCode.toUpperCase() === candidate.teamCode.trim().toUpperCase())) throw new DuplicateTeamError("teamCode");
}
function assertTournamentEligible(tournaments: Array<{ id: string; tournamentStatus: string; archivedAt: string | null; deletedAt: string | null }>, tournamentId: string) {
  const tournament = tournaments.find((item) => item.id === tournamentId && item.deletedAt === null);
  if (!tournament) throw new TeamTransitionError("Select an existing tournament.");
  if (tournament.archivedAt || ["CANCELLED", "COMPLETED"].includes(tournament.tournamentStatus)) throw new TeamTransitionError("Teams can only be registered in draft, upcoming, or active tournaments.");
}
function requireTeam(teams: StoredTeam[], teamId: string) { const team = teams.find((record) => record.id === teamId && record.deletedAt === null); if (!team) throw new TeamNotFoundError(); return team; }
function toTeam({ deletedAt: _deletedAt, ...team }: StoredTeam): Team { void _deletedAt; return team; }
