import { z } from "zod";
import { BATTING_STYLES, BOWLING_STYLES, PLAYER_AVAILABILITIES, PLAYER_ROLES, PLAYER_STATUSES, PLAYING_SKILLS } from "@/features/player-management/types/player.types";
import { PLAYING_ROLES } from "@/features/team-management/types/team.types";

const optionalEmail = z.union([z.email("Enter a valid email address.").max(254).transform((value) => value.toLowerCase()), z.literal(""), z.null()]).transform((value) => value || null);
const optionalMobile = z.union([z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, "Enter a valid phone number with country code."), z.literal(""), z.null()]).transform((value) => value || null);
const optionalDate = z.union([z.iso.date("Enter a valid date."), z.literal(""), z.null()]).transform((value) => value || null);
const imagePath = z.union([
  z.string().regex(/^\/(?!\/).+$/, "Choose a valid image path."),
  z.url("Enter a valid image URL.").refine((value) => new URL(value).protocol === "https:", "Image URLs must use HTTPS."),
  z.literal(""), z.null(),
]).transform((value) => value || null);

const playerFields = z.object({
  fullName: z.string().trim().min(2, "Enter the player's full name.").max(120),
  displayName: z.string().trim().min(2, "Enter a display name.").max(60),
  playerCode: z.string().trim().toUpperCase().min(2).max(24).regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, "Use letters, numbers, and hyphens for the player code."),
  profileImage: imagePath, dateOfBirth: optionalDate, mobileNumber: optionalMobile, email: optionalEmail,
  city: z.string().trim().max(100), playerRole: z.enum(PLAYER_ROLES), battingStyle: z.enum(BATTING_STYLES),
  bowlingStyle: z.enum(BOWLING_STYLES), playingSkills: z.array(z.enum(PLAYING_SKILLS)).max(PLAYING_SKILLS.length).refine((skills) => new Set(skills).size === skills.length, "Remove duplicate skills."),
  biography: z.string().trim().max(3000), playerStatus: z.enum(PLAYER_STATUSES),
});
export const createPlayerSchema = playerFields;
export const updatePlayerSchema = playerFields.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");
export const playerStatusSchema = z.object({ playerStatus: z.enum(PLAYER_STATUSES) });
export const playerListQuerySchema = z.object({
  search: z.string().trim().max(100).default(""), role: z.enum(["ALL", ...PLAYER_ROLES]).default("ALL"), status: z.enum(["ALL", ...PLAYER_STATUSES]).default("ALL"),
  tournamentId: z.string().default(""), teamId: z.string().default(""), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(12),
  sortBy: z.enum(["fullName", "playerCode", "playerRole", "createdAt"]).default("fullName"), sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export const createPlayerMembershipSchema = z.object({
  tournamentId: z.string().uuid(), teamId: z.string().uuid(), jerseyNumber: z.number().int().min(0).max(999),
  playingRole: z.enum(PLAYING_ROLES), availability: z.enum(PLAYER_AVAILABILITIES).default("AVAILABLE"),
  transferFromTeamId: z.string().uuid().optional(),
});
export const updatePlayerMembershipSchema = z.object({
  jerseyNumber: z.number().int().min(0).max(999).optional(), playingRole: z.enum(PLAYING_ROLES).optional(), availability: z.enum(PLAYER_AVAILABILITIES).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one membership field to update.");
export const playerStatisticsQuerySchema = z.object({ tournamentId: z.string().uuid().optional() });
export const availablePlayersQuerySchema = z.object({ tournamentId: z.string().uuid(), search: z.string().trim().max(100).default(""), role: z.enum(["ALL", ...PLAYER_ROLES]).default("ALL") });

export type CreatePlayerInput = z.output<typeof createPlayerSchema>;
export type UpdatePlayerInput = z.output<typeof updatePlayerSchema>;
export type PlayerFormInput = z.input<typeof createPlayerSchema>;
export type CreatePlayerMembershipInput = z.output<typeof createPlayerMembershipSchema>;
