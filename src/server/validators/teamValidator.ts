import "server-only";

import { z } from "zod";
import { availablePlayersQuerySchema, createMembershipSchema, createTeamSchema, leadershipSchema, teamListQuerySchema, teamStatusSchema, updateMembershipSchema, updateTeamSchema } from "@/features/team-management/validations/team.validation";
import { RequestValidationError } from "@/server/errors/requestValidationError";

function parse<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) { const field = issue.path.join(".") || "request"; fieldErrors[field] ??= []; fieldErrors[field].push(issue.message); }
  throw new RequestValidationError(fieldErrors);
}

export const validateCreateTeamRequest = (value: unknown) => parse(createTeamSchema, value);
export const validateUpdateTeamRequest = (value: unknown) => parse(updateTeamSchema, value);
export const validateTeamStatusRequest = (value: unknown) => parse(teamStatusSchema, value);
export const validateTeamLeadershipRequest = (value: unknown) => parse(leadershipSchema, value);
export const validateCreateMembershipRequest = (value: unknown) => parse(createMembershipSchema, value);
export const validateUpdateMembershipRequest = (value: unknown) => parse(updateMembershipSchema, value);
export const validateTeamListQuery = (query: URLSearchParams) => parse(teamListQuerySchema, Object.fromEntries(query.entries()));
export const validateAvailablePlayersQuery = (query: URLSearchParams) => parse(availablePlayersQuerySchema, Object.fromEntries(query.entries()));
