import "server-only";

import { z } from "zod";
import type { User } from "@/features/user-management/types/user.types";
import { createTeamSchema, updateTeamSchema } from "@/features/team-management/validations/team.validation";
import type { TeamListFilters } from "@/features/team-management/types/team.types";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import { TeamNotFoundError } from "@/server/errors/teamErrors";
import * as repository from "@/server/repositories/teamRepository";
import * as membershipRepository from "@/server/repositories/teamMembershipRepository";

function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input); if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) { const field = issue.path.join(".") || "request"; fieldErrors[field] ??= []; fieldErrors[field].push(issue.message); }
  throw new RequestValidationError(fieldErrors);
}

export const getAllTeams = (filters: TeamListFilters) => repository.getAllTeams(filters);
export async function getTeamById(teamId: string) { const team = await repository.getTeamById(teamId); if (!team) throw new TeamNotFoundError(); return team; }
export const getPublicTeams = () => repository.getPublicTeams();
export const getPublicTeamById = (teamId: string) => repository.getPublicTeamById(teamId);
export const getTeamSquad = (teamId: string) => membershipRepository.getTeamSquad(teamId);
export function createTeam(input: unknown, actor: User) { return repository.createTeam(parseInput(createTeamSchema, input), actor); }
export function updateTeam(teamId: string, input: unknown, actor: User) { return repository.updateTeam(teamId, parseInput(updateTeamSchema, input), actor); }
export const changeTeamStatus = repository.changeTeamStatus;
export const deleteTeam = repository.deleteTeam;
export const assignPlayerToTeam = membershipRepository.assignPlayerToTeam;
export function addMembership(teamId: string, input: Parameters<typeof membershipRepository.assignPlayerToTeam>[1], actor: User) { return membershipRepository.assignPlayerToTeam(teamId, input, actor); }
export const updateMembership = membershipRepository.updatePlayerMembership;
export const removeMembership = membershipRepository.releasePlayerFromTeam;
export const setTeamLeadership = membershipRepository.setTeamLeadership;
export const assignTeamCaptain = membershipRepository.assignTeamCaptain;
export const assignTeamViceCaptain = membershipRepository.assignTeamViceCaptain;
export const updatePlayerJerseyNumber = membershipRepository.updatePlayerJerseyNumber;
export const getAvailablePlayersForTeam = membershipRepository.getAvailablePlayersForTournament;
