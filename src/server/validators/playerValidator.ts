import "server-only";
import { z } from "zod";
import { availablePlayersQuerySchema, createPlayerMembershipSchema, createPlayerSchema, playerListQuerySchema, playerStatisticsQuerySchema, playerStatusSchema, updatePlayerMembershipSchema, updatePlayerSchema } from "@/features/player-management/validations/player.validation";
import { RequestValidationError } from "@/server/errors/requestValidationError";
function parse<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value); if (result.success) return result.data;
  const errors: Record<string, string[]> = {}; for (const issue of result.error.issues) { const key = issue.path.join(".") || "request"; errors[key] ??= []; errors[key].push(issue.message); }
  throw new RequestValidationError(errors);
}
export const validateCreatePlayerRequest = (value: unknown) => parse(createPlayerSchema, value);
export const validateUpdatePlayerRequest = (value: unknown) => parse(updatePlayerSchema, value);
export const validatePlayerStatusRequest = (value: unknown) => parse(playerStatusSchema, value);
export const validatePlayerListQuery = (query: URLSearchParams) => parse(playerListQuerySchema, Object.fromEntries(query.entries()));
export const validateCreatePlayerMembershipRequest = (value: unknown) => parse(createPlayerMembershipSchema, value);
export const validateUpdatePlayerMembershipRequest = (value: unknown) => parse(updatePlayerMembershipSchema, value);
export const validatePlayerStatisticsQuery = (query: URLSearchParams) => parse(playerStatisticsQuerySchema, Object.fromEntries(query.entries()));
export const validateAvailablePlayersQuery = (query: URLSearchParams) => parse(availablePlayersQuerySchema, Object.fromEntries(query.entries()));
