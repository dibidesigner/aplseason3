import "server-only";

import { randomUUID } from "node:crypto";
import type { Player, PlayerListFilters, PlayerListResult, PlayerMembershipView, PlayerStatistics, PublicPlayer } from "@/features/player-management/types/player.types";
import type { CreatePlayerInput, UpdatePlayerInput } from "@/features/player-management/validations/player.validation";
import type { User } from "@/features/user-management/types/user.types";
import { DuplicatePlayerCodeError, PlayerHasDependenciesError, PlayerNotFoundError, PlayerTransitionError } from "@/server/errors/playerErrors";
import { getPlayerMatchCount } from "@/server/repositories/playerDependencyRepository";
import { readDevelopmentUserStore, updateDevelopmentUserStore, type DevelopmentUserStore } from "@/server/repositories/developmentUserStore";

type StoredPlayer = Player & { deletedAt: string | null };

function addPlayerActivity(store: DevelopmentUserStore, actor: User, player: Player, action: "PLAYER_CREATED" | "PLAYER_UPDATED" | "PLAYER_STATUS_CHANGED" | "PLAYER_DELETED") {
  store.playerActivityLog.push({ id: randomUUID(), action, playerId: player.id, playerName: player.fullName, performedById: actor.id, performedByName: actor.fullName, timestamp: new Date().toISOString() });
}

export async function getAllPlayers(filters: PlayerListFilters): Promise<PlayerListResult> {
  return readDevelopmentUserStore((store) => {
    const activeRecords = store.players.filter((player) => player.deletedAt === null);
    const search = filters.search.toLocaleLowerCase();
    const filtered = activeRecords.filter((player) => {
      const memberships = store.teamMemberships.filter((membership) => membership.playerId === player.id && membership.membershipStatus === "ACTIVE");
      return (!search || `${player.fullName} ${player.displayName} ${player.playerCode}`.toLocaleLowerCase().includes(search))
        && (filters.role === "ALL" || player.playerRole === filters.role)
        && (filters.status === "ALL" || player.playerStatus === filters.status)
        && (!filters.tournamentId || memberships.some((membership) => membership.tournamentId === filters.tournamentId))
        && (!filters.teamId || memberships.some((membership) => membership.teamId === filters.teamId));
    });
    filtered.sort((a, b) => { const compare = String(a[filters.sortBy]).localeCompare(String(b[filters.sortBy]), undefined, { sensitivity: "base" }); return filters.sortOrder === "asc" ? compare : -compare; });
    const totalPlayers = filtered.length;
    return {
      players: filtered.slice((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize).map((player) => {
        const memberships = store.teamMemberships.filter((membership) => membership.playerId === player.id && membership.membershipStatus === "ACTIVE").map((membership) => ({
          teamId: membership.teamId, teamName: store.teams.find((team) => team.id === membership.teamId)?.teamName ?? "Team unavailable",
          tournamentId: membership.tournamentId, tournamentName: store.tournaments.find((tournament) => tournament.id === membership.tournamentId)?.tournamentName ?? "Tournament unavailable",
          membershipStatus: membership.membershipStatus, availability: membership.availability,
        }));
        return { ...toPlayer(player), memberships, activeMembershipCount: memberships.length };
      }),
      pagination: { page: filters.page, pageSize: filters.pageSize, totalPlayers, totalPages: Math.max(1, Math.ceil(totalPlayers / filters.pageSize)) },
      statistics: { totalPlayers: activeRecords.length, activePlayers: activeRecords.filter((player) => player.playerStatus === "ACTIVE").length, inactivePlayers: activeRecords.filter((player) => player.playerStatus === "INACTIVE").length, allRounders: activeRecords.filter((player) => player.playerRole === "ALL_ROUNDER").length },
    };
  });
}

export async function getPlayerById(playerId: string): Promise<Player | null> {
  return readDevelopmentUserStore((store) => { const player = store.players.find((record) => record.id === playerId && record.deletedAt === null); return player ? toPlayer(player) : null; });
}

export async function getPlayerMemberships(playerId: string): Promise<PlayerMembershipView[]> {
  return readDevelopmentUserStore((store) => {
    if (!store.players.some((player) => player.id === playerId && player.deletedAt === null)) throw new PlayerNotFoundError();
    return store.teamMemberships.filter((membership) => membership.playerId === playerId).map((membership) => ({
      ...membership,
      tournamentName: store.tournaments.find((tournament) => tournament.id === membership.tournamentId)?.tournamentName ?? "Tournament unavailable",
      teamName: store.teams.find((team) => team.id === membership.teamId)?.teamName ?? "Team unavailable",
      teamLogo: store.teams.find((team) => team.id === membership.teamId)?.teamLogo ?? null,
    }));
  });
}

export async function getPublicPlayers(): Promise<PublicPlayer[]> {
  return readDevelopmentUserStore((store) => store.players.filter((player) => player.deletedAt === null && player.playerStatus === "ACTIVE").map(toPublicPlayer));
}
export async function getPublicPlayerById(playerId: string): Promise<PublicPlayer | null> {
  return readDevelopmentUserStore((store) => { const player = store.players.find((record) => record.id === playerId && record.deletedAt === null && record.playerStatus === "ACTIVE"); return player ? toPublicPlayer(player) : null; });
}

export async function createPlayer(input: CreatePlayerInput, actor: User): Promise<Player> {
  return updateDevelopmentUserStore((store) => {
    assertUniquePlayerCode(store.players, input.playerCode);
    const now = new Date().toISOString(); const player: StoredPlayer = { ...input, playerCode: input.playerCode.toUpperCase(), id: randomUUID(), createdAt: now, updatedAt: now, deletedAt: null };
    store.players.push(player); addPlayerActivity(store, actor, player, "PLAYER_CREATED"); return toPlayer(player);
  });
}

export async function updatePlayer(playerId: string, input: UpdatePlayerInput, actor: User): Promise<Player> {
  return updateDevelopmentUserStore((store) => {
    const player = requirePlayer(store.players, playerId);
    if (input.playerCode) assertUniquePlayerCode(store.players, input.playerCode, playerId);
    Object.assign(player, input, { ...(input.playerCode ? { playerCode: input.playerCode.toUpperCase() } : {}), updatedAt: new Date().toISOString() });
    addPlayerActivity(store, actor, player, "PLAYER_UPDATED"); return toPlayer(player);
  });
}

export async function changePlayerStatus(playerId: string, playerStatus: Player["playerStatus"], actor: User): Promise<Player> {
  return updateDevelopmentUserStore((store) => {
    const player = requirePlayer(store.players, playerId);
    if (player.playerStatus === playerStatus) throw new PlayerTransitionError(`Player is already ${playerStatus.toLowerCase()}.`);
    player.playerStatus = playerStatus; player.updatedAt = new Date().toISOString(); addPlayerActivity(store, actor, player, "PLAYER_STATUS_CHANGED");
    if (playerStatus === "INACTIVE") {
      for (const membership of store.teamMemberships.filter((entry) => entry.playerId === playerId && entry.membershipStatus === "ACTIVE")) {
        membership.availability = "UNAVAILABLE"; membership.updatedAt = player.updatedAt;
        const team = store.teams.find((record) => record.id === membership.teamId);
        if (team) {
          if (team.teamCaptainId === playerId) team.teamCaptainId = null;
          if (team.teamViceCaptainId === playerId) team.teamViceCaptainId = null;
          team.updatedAt = player.updatedAt;
          store.teamActivityLog.push({ id: randomUUID(), action: "MEMBERSHIP_UPDATED", teamId: team.id, teamName: team.teamName, tournamentId: team.tournamentId, performedById: actor.id, performedByName: actor.fullName, timestamp: player.updatedAt });
        }
      }
    }
    return toPlayer(player);
  });
}

export async function deletePlayer(playerId: string, actor: User): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const player = requirePlayer(store.players, playerId);
    const membershipCount = store.teamMemberships.filter((membership) => membership.playerId === playerId).length;
    const matchCount = getPlayerMatchCount(playerId);
    if (membershipCount || matchCount) throw new PlayerHasDependenciesError(membershipCount, matchCount);
    player.deletedAt = new Date().toISOString(); player.updatedAt = player.deletedAt; addPlayerActivity(store, actor, player, "PLAYER_DELETED");
  });
}

/** Match Management does not exist yet; values remain zero and are explicitly unavailable. */
export async function calculatePlayerStatistics(playerId: string): Promise<PlayerStatistics> {
  const player = await getPlayerById(playerId); if (!player) throw new PlayerNotFoundError();
  return { available: false, batting: { matches: 0, innings: 0, runs: 0, highestScore: 0, average: 0, strikeRate: 0, fours: 0, sixes: 0, halfCenturies: 0, centuries: 0 }, bowling: { overs: 0, runsConceded: 0, wickets: 0, average: 0, economyRate: 0, bestBowling: "0/0", maidens: 0 }, fielding: { catches: 0, runOuts: 0, stumpings: 0 }, message: "Statistics will be available after match records are added." };
}

export interface PlayerRepositoryContract {
  getAllPlayers: typeof getAllPlayers; getPlayerById: typeof getPlayerById; getPlayerMemberships: typeof getPlayerMemberships;
  createPlayer: typeof createPlayer; updatePlayer: typeof updatePlayer; changePlayerStatus: typeof changePlayerStatus;
  deletePlayer: typeof deletePlayer; calculatePlayerStatistics: typeof calculatePlayerStatistics;
}
export const developmentPlayerRepository: PlayerRepositoryContract = { getAllPlayers, getPlayerById, getPlayerMemberships, createPlayer, updatePlayer, changePlayerStatus, deletePlayer, calculatePlayerStatistics };

function assertUniquePlayerCode(players: StoredPlayer[], code: string, excludedId?: string) {
  const normalized = code.trim().toUpperCase();
  if (players.some((player) => player.deletedAt === null && player.id !== excludedId && player.playerCode.toUpperCase() === normalized)) throw new DuplicatePlayerCodeError();
}
function requirePlayer(players: StoredPlayer[], playerId: string): StoredPlayer { const player = players.find((record) => record.id === playerId && record.deletedAt === null); if (!player) throw new PlayerNotFoundError(); return player; }
function toPlayer({ deletedAt: _deletedAt, ...player }: StoredPlayer): Player { void _deletedAt; return player; }
function toPublicPlayer(player: StoredPlayer): PublicPlayer {
  const { id, playerCode, fullName, displayName, profileImage, city, playerRole, battingStyle, bowlingStyle, playingSkills, biography, playerStatus } = player;
  return { id, playerCode, fullName, displayName, profileImage, city, playerRole, battingStyle, bowlingStyle, playingSkills, biography, playerStatus };
}
