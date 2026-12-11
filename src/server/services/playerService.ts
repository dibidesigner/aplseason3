import "server-only";

import { z } from "zod";
import type { User } from "@/features/user-management/types/user.types";
import { createPlayerSchema, updatePlayerSchema } from "@/features/player-management/validations/player.validation";
import type { PlayerListFilters } from "@/features/player-management/types/player.types";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import { PlayerNotFoundError } from "@/server/errors/playerErrors";
import * as players from "@/server/repositories/playerRepository";
import * as memberships from "@/server/repositories/teamMembershipRepository";

function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input); if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) { const field = issue.path.join(".") || "request"; fieldErrors[field] ??= []; fieldErrors[field].push(issue.message); }
  throw new RequestValidationError(fieldErrors);
}

export const getAllPlayers = (filters: PlayerListFilters) => players.getAllPlayers(filters);
export async function getPlayerById(playerId: string) { const player = await players.getPlayerById(playerId); if (!player) throw new PlayerNotFoundError(); return player; }
export async function getPlayerProfile(playerId: string) { const [player, playerMemberships, statistics] = await Promise.all([getPlayerById(playerId), players.getPlayerMemberships(playerId), players.calculatePlayerStatistics(playerId)]); return { player, memberships: playerMemberships, statistics }; }
export const getPlayerMemberships = async (playerId: string) => { await getPlayerById(playerId); return players.getPlayerMemberships(playerId); };
export const getPublicPlayers = () => players.getPublicPlayers();
export const getPublicPlayerById = (playerId: string) => players.getPublicPlayerById(playerId);
export const createPlayer = (input: unknown, actor: User) => players.createPlayer(parseInput(createPlayerSchema, input), actor);
export const updatePlayer = (playerId: string, input: unknown, actor: User) => players.updatePlayer(playerId, parseInput(updatePlayerSchema, input), actor);
export const changePlayerStatus = players.changePlayerStatus;
export const deletePlayer = players.deletePlayer;
export const calculatePlayerStatistics = players.calculatePlayerStatistics;
export const getAvailablePlayersForTeam = memberships.getAvailablePlayersForTournament;
export const assignPlayerToTeam = memberships.assignPlayerToTeam;
export const transferPlayerToTeam = memberships.assignPlayerToTeam;
export const updatePlayerMembership = memberships.updatePlayerMembership;
export const removePlayerFromTeam = memberships.releasePlayerFromTeam;
export const updatePlayerJerseyNumber = memberships.updatePlayerJerseyNumber;
