import "server-only";

import { z } from "zod";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import { createTournamentSchema, tournamentListQuerySchema, tournamentStatusSchema, updateTournamentSchema } from "@/features/tournament-management/validations/tournament.validation";

function parseSchema<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".") || "request";
    fieldErrors[field] ??= [];
    fieldErrors[field].push(issue.message);
  }
  throw new RequestValidationError(fieldErrors);
}

export function validateCreateTournamentRequest(value: unknown) { return parseSchema(createTournamentSchema, value); }
export function validateUpdateTournamentRequest(value: unknown) { return parseSchema(updateTournamentSchema, value); }
export function validateTournamentListQuery(query: URLSearchParams) { return parseSchema(tournamentListQuerySchema, Object.fromEntries(query.entries())); }
export function validateTournamentStatusRequest(body: unknown) { return parseSchema(tournamentStatusSchema, body); }
