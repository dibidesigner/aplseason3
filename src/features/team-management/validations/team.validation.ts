import { z } from "zod";

const teamFields = z.object({
  tournamentId: z.string().uuid("Choose a valid tournament."),
  teamName: z.string().trim().min(2, "Team name must contain at least 2 characters.").max(100),
  shortName: z.string().trim().min(2).max(20),
  teamCode: z.string().trim().toUpperCase().min(2).max(20).regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, "Use letters, numbers, and hyphens for the team code."),
  teamLogo: z.union([z.string().regex(/^\/(?!\/).+$/, "Enter a valid local image path."), z.url().refine((value) => new URL(value).protocol === "https:", "Logo URLs must use HTTPS."), z.literal(""), z.null()]).transform((value) => value || null),
  teamDescription: z.string().trim().max(2000), teamCaptainId: z.string().uuid().nullable(), teamViceCaptainId: z.string().uuid().nullable(),
  homeVenue: z.string().trim().max(120), jerseyPrimaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  jerseySecondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/), teamStatus: z.enum(["ACTIVE", "INACTIVE"]),
});

export const createTeamSchema = teamFields.superRefine(validateLeadership);
export const updateTeamSchema = teamFields.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.").superRefine(validateLeadership);
export const teamStatusSchema = z.object({ teamStatus: z.enum(["ACTIVE", "INACTIVE"]) });
export const teamListQuerySchema = z.object({
  search: z.string().trim().max(100).default(""), tournamentId: z.string().default(""), status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(12),
  sortBy: z.enum(["teamName", "createdAt", "teamStatus"]).default("teamName"), sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export const leadershipSchema = z.object({ teamCaptainId: z.string().uuid().nullable(), teamViceCaptainId: z.string().uuid().nullable() }).superRefine(validateLeadership);
export const createMembershipSchema = z.object({ playerId: z.string().uuid(), jerseyNumber: z.number().int().min(0).max(999), playingRole: z.enum(["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]), availability: z.enum(["AVAILABLE", "UNAVAILABLE", "INJURED", "RETIRED"]).default("AVAILABLE"), transferFromTeamId: z.string().uuid().optional() });
export const updateMembershipSchema = z.object({ jerseyNumber: z.number().int().min(0).max(999).optional(), playingRole: z.enum(["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]).optional(), availability: z.enum(["AVAILABLE", "UNAVAILABLE", "INJURED", "RETIRED"]).optional() }).refine((value) => Object.keys(value).length > 0);
export const availablePlayersQuerySchema = z.object({ tournamentId: z.string().uuid("Choose a valid tournament."), search: z.string().trim().max(100).default(""), role: z.enum(["ALL", "BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]).default("ALL") });

function validateLeadership(value: { teamCaptainId?: string | null; teamViceCaptainId?: string | null }, context: z.RefinementCtx) {
  if (value.teamCaptainId && value.teamCaptainId === value.teamViceCaptainId) context.addIssue({ code: "custom", path: ["teamViceCaptainId"], message: "Captain and vice-captain must be different players." });
}

export type CreateTeamInput = z.output<typeof createTeamSchema>;
export type UpdateTeamInput = z.output<typeof updateTeamSchema>;
