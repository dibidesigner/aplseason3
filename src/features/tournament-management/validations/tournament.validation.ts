import { z } from "zod";

const dateSchema = z.iso.date("Enter a valid date.");
const pointsConfigurationSchema = z.object({
  winPoints: z.number().int().min(0).max(100),
  tiePoints: z.number().int().min(0).max(100),
  noResultPoints: z.number().int().min(0).max(100),
  lossPoints: z.number().int().min(0).max(100),
  nrrEnabled: z.boolean(),
  superOverEnabled: z.boolean(),
});
const publicLogoUrlSchema = z.url("Enter a valid HTTPS image URL.").refine((value) => {
  try {
    const parsedUrl = new URL(value);
    return parsedUrl.protocol === "https:" && !parsedUrl.username && !parsedUrl.password;
  } catch {
    return false;
  }
}, "Logo URLs must use HTTPS and cannot contain credentials.");

const tournamentFieldsSchema = z.object({
  tournamentName: z.string().trim().min(3, "Tournament name must contain at least 3 characters.").max(120),
  tournamentCode: z.string().trim().toUpperCase().min(3).max(20).regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, "Use uppercase letters, numbers, and hyphens for the code."),
  seasonNumber: z.number().int().positive("Season number must be a positive whole number.").max(999),
  tournamentLogo: z.union([publicLogoUrlSchema, z.string().regex(/^\/(?!\/).+$/, "Enter a valid URL or local image path."), z.literal(""), z.null()]).transform((value) => value || null),
  description: z.string().trim().max(2000),
  startDate: dateSchema,
  endDate: dateSchema,
  registrationStartDate: dateSchema,
  registrationEndDate: dateSchema,
  venue: z.string().trim().min(2, "Venue is required.").max(120),
  city: z.string().trim().min(2, "City is required.").max(100),
  state: z.string().trim().min(2, "State or region is required.").max(100),
  country: z.string().trim().min(2, "Country is required.").max(100),
  totalTeams: z.number().int().positive().max(32),
  totalOvers: z.number().int().min(1).max(50),
  matchFormat: z.enum(["T10", "T20", "CUSTOM"]),
  customOvers: z.number().int().min(1).max(50).nullable(),
  maximumPlayingXI: z.number().int().min(1).max(15),
  maximumSubstitutePlayers: z.number().int().min(0).max(15),
  tournamentStatus: z.enum(["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]),
  visibility: z.enum(["PRIVATE", "PUBLIC"]),
  pointsConfiguration: pointsConfigurationSchema,
});

export const tournamentSchema = tournamentFieldsSchema.superRefine((tournament, context) => {
  if (tournament.startDate > tournament.endDate) {
    context.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the start date." });
  }
  if (tournament.registrationStartDate > tournament.registrationEndDate) {
    context.addIssue({ code: "custom", path: ["registrationEndDate"], message: "Registration end must be on or after registration start." });
  }
  if (tournament.registrationEndDate > tournament.startDate) {
    context.addIssue({ code: "custom", path: ["registrationEndDate"], message: "Registration must close before the tournament starts." });
  }
  if (tournament.matchFormat === "T10" && tournament.totalOvers !== 10) {
    context.addIssue({ code: "custom", path: ["totalOvers"], message: "T10 tournaments must use 10 overs per innings." });
  }
  if (tournament.matchFormat === "T20" && tournament.totalOvers !== 20) {
    context.addIssue({ code: "custom", path: ["totalOvers"], message: "T20 tournaments must use 20 overs per innings." });
  }
  if (tournament.matchFormat === "CUSTOM" && (tournament.customOvers === null || tournament.totalOvers !== tournament.customOvers)) {
    context.addIssue({ code: "custom", path: ["customOvers"], message: "Custom format requires custom overs that match overs per innings." });
  }
  if (tournament.matchFormat !== "CUSTOM" && tournament.customOvers !== null) {
    context.addIssue({ code: "custom", path: ["customOvers"], message: "Custom overs are only available for the custom format." });
  }
});

export const createTournamentSchema = tournamentSchema;
export const updateTournamentSchema = tournamentFieldsSchema.omit({ tournamentStatus: true, visibility: true }).partial().refine((values) => Object.keys(values).length > 0, "Provide at least one tournament field to update.");

export const tournamentListQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),
  status: z.enum(["ALL", "DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]).default("ALL"),
  season: z.union([z.literal("ALL"), z.coerce.number().int().positive()]).default("ALL"),
  visibility: z.enum(["ALL", "PRIVATE", "PUBLIC"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["tournamentName", "seasonNumber", "startDate", "createdAt", "tournamentStatus"]).default("startDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const tournamentStatusSchema = z.object({ tournamentStatus: z.enum(["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]) });

export type CreateTournamentInput = z.output<typeof createTournamentSchema>;
export type TournamentFormInput = z.input<typeof createTournamentSchema>;
export type ParsedTournamentInput = CreateTournamentInput;
export type UpdateTournamentInput = z.input<typeof updateTournamentSchema>;
