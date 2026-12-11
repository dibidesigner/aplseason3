import { z } from "zod";

const fullNameSchema = z.string().trim().min(2, "Enter the user's full name.").max(100, "Full name must be 100 characters or fewer.");
const usernameSchema = z.string().trim().min(3, "Username must contain at least 3 characters.").max(32, "Username must be 32 characters or fewer.").regex(/^[a-zA-Z0-9._-]+$/, "Use only letters, numbers, dots, underscores, and hyphens.");
const emailSchema = z.email("Enter a valid email address.").max(254, "Email must be 254 characters or fewer.").transform((email) => email.toLowerCase());
const mobileNumberSchema = z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, "Enter a valid phone number with country code.");
const userRoleSchema = z.enum(["SUPER_ADMIN", "ADMIN"]);
const userStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const passwordSchema = z.string()
  .min(12, "Password must contain at least 12 characters.")
  .max(128, "Password must be 128 characters or fewer.")
  .regex(/[a-z]/, "Password must include a lowercase letter.")
  .regex(/[A-Z]/, "Password must include an uppercase letter.")
  .regex(/[0-9]/, "Password must include a number.")
  .regex(/[^a-zA-Z0-9]/, "Password must include a symbol.");

export const createUserSchema = z.object({
  fullName: fullNameSchema,
  username: usernameSchema,
  email: emailSchema,
  mobileNumber: mobileNumberSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  role: userRoleSchema,
  status: userStatusSchema.default("ACTIVE"),
}).refine((values) => values.password === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});

export const updateUserSchema = z.object({
  fullName: fullNameSchema.optional(),
  username: usernameSchema.optional(),
  email: emailSchema.optional(),
  mobileNumber: mobileNumberSchema.optional(),
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
}).refine((values) => Object.keys(values).length > 0, "Provide at least one user field to update.");

export const updateUserStatusSchema = z.object({ status: userStatusSchema });

export const resetUserPasswordSchema = z.object({
  newPassword: passwordSchema,
  confirmPassword: z.string(),
}).refine((values) => values.newPassword === values.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});

export const adminLoginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email.").max(254),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const userListQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),
  role: z.enum(["ALL", "SUPER_ADMIN", "ADMIN"]).default("ALL"),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["fullName", "username", "email", "createdAt", "lastLoginAt"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
