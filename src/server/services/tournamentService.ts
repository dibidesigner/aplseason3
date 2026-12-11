import "server-only";

import { z } from "zod";
import type { User } from "@/features/user-management/types/user.types";
import type { TournamentFilters, TournamentStatus } from "@/features/tournament-management/types/tournament.types";
import { createTournamentSchema, tournamentSchema, type CreateTournamentInput, type UpdateTournamentInput } from "@/features/tournament-management/validations/tournament.validation";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import { TournamentNotFoundError, TournamentTransitionError } from "@/server/errors/tournamentErrors";
import { developmentTournamentRepository } from "@/server/repositories/tournamentRepository";

function parseTournamentInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".") || "request";
    fieldErrors[field] ??= [];
    fieldErrors[field].push(issue.message);
  }
  throw new RequestValidationError(fieldErrors);
}

export function getAllTournaments(filters: TournamentFilters) { return developmentTournamentRepository.getAllTournaments(filters); }
export function getPublicTournaments(filters: TournamentFilters) { return developmentTournamentRepository.getPublicTournaments(filters); }

export async function getTournamentById(tournamentId: string) {
  const tournament = await developmentTournamentRepository.getTournamentById(tournamentId);
  if (!tournament) throw new TournamentNotFoundError();
  return tournament;
}

export function getPublicTournamentById(tournamentId: string) { return developmentTournamentRepository.getPublicTournamentById(tournamentId); }

export async function createTournament(input: CreateTournamentInput, actor: User) {
  const parsedInput = parseTournamentInput(createTournamentSchema, input);
  if (parsedInput.tournamentStatus !== "DRAFT" || parsedInput.visibility !== "PRIVATE") {
    throw new TournamentTransitionError("New tournaments must begin as private drafts. Publish them after configuration is complete.");
  }
  return developmentTournamentRepository.createTournament(parsedInput, actor);
}

export async function updateTournament(tournamentId: string, input: UpdateTournamentInput, actor: User) {
  const existingTournament = await getTournamentById(tournamentId);
  const parsedInput = parseTournamentInput(tournamentSchema, { ...existingTournament, ...input });
  return developmentTournamentRepository.updateTournament(tournamentId, parsedInput, actor);
}

export function deleteTournament(tournamentId: string, actor: User) { return developmentTournamentRepository.deleteTournament(tournamentId, actor); }
export function publishTournament(tournamentId: string, actor: User) { return developmentTournamentRepository.publishTournament(tournamentId, actor); }
export function unpublishTournament(tournamentId: string, actor: User) { return developmentTournamentRepository.unpublishTournament(tournamentId, actor); }
export function archiveTournament(tournamentId: string, actor: User) { return developmentTournamentRepository.archiveTournament(tournamentId, actor); }
export function changeTournamentStatus(tournamentId: string, status: TournamentStatus, actor: User) { return developmentTournamentRepository.changeTournamentStatus(tournamentId, status, actor); }
