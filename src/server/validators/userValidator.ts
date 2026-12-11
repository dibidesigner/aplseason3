import "server-only";

import { z } from "zod";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import {
  adminLoginSchema,
  createUserSchema,
  resetUserPasswordSchema,
  updateUserSchema,
  updateUserStatusSchema,
  userListQuerySchema,
} from "@/features/user-management/validations/user.validation";

export { RequestValidationError };

function parseRequestBody<Schema extends z.ZodType>(schema: Schema, body: unknown): z.output<Schema> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".") || "request";
    fieldErrors[field] ??= [];
    fieldErrors[field].push(issue.message);
  }

  throw new RequestValidationError(fieldErrors);
}

export function validateCreateUserRequest(body: unknown) {
  return parseRequestBody(createUserSchema, body);
}

export function validateUpdateUserRequest(body: unknown) {
  return parseRequestBody(updateUserSchema, body);
}

export function validateUserStatusRequest(body: unknown) {
  return parseRequestBody(updateUserStatusSchema, body);
}

export function validateResetPasswordRequest(body: unknown) {
  return parseRequestBody(resetUserPasswordSchema, body);
}

export function validateAdminLoginRequest(body: unknown) {
  return parseRequestBody(adminLoginSchema, body);
}

export function validateUserListQuery(query: URLSearchParams) {
  const result = userListQuerySchema.safeParse(Object.fromEntries(query.entries()));
  if (result.success) return result.data;

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".") || "query";
    fieldErrors[field] ??= [];
    fieldErrors[field].push(issue.message);
  }

  throw new RequestValidationError(fieldErrors);
}
