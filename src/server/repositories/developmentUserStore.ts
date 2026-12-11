import "server-only";

import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";
import { createUserSchema } from "@/features/user-management/validations/user.validation";
import type { User, UserRole, UserStatus } from "@/features/user-management/types/user.types";
import type { Tournament, TournamentActivityLogEntry } from "@/features/tournament-management/types/tournament.types";
import type { Team, TeamMembership } from "@/features/team-management/types/team.types";
import type { Player } from "@/features/player-management/types/player.types";

export interface TeamActivityLogEntry {
  id: string; action: "TEAM_CREATED" | "TEAM_UPDATED" | "TEAM_STATUS_CHANGED" | "TEAM_DELETED" | "MEMBERSHIP_ASSIGNED" | "MEMBERSHIP_UPDATED" | "MEMBERSHIP_RELEASED" | "MEMBERSHIP_TRANSFERRED" | "LEADERSHIP_UPDATED";
  teamId: string; teamName: string; tournamentId: string; performedById: string; performedByName: string; timestamp: string;
}
export interface PlayerActivityLogEntry { id: string; action: "PLAYER_CREATED" | "PLAYER_UPDATED" | "PLAYER_STATUS_CHANGED" | "PLAYER_DELETED"; playerId: string; playerName: string; performedById: string; performedByName: string; timestamp: string; }

const PASSWORD_HASH_ROUNDS = 12;
const STORE_VERSION = 1;

export type UserManagementAction =
  | "USER_CREATED"
  | "USER_UPDATED"
  | "ROLE_CHANGED"
  | "USER_ACTIVATED"
  | "USER_DEACTIVATED"
  | "PASSWORD_RESET"
  | "USER_DELETED";

export interface StoredUser extends User {
  passwordHash: string;
  deletedAt?: string;
}

export interface StoredSession {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
}

export interface ActivityLogEntry {
  id: string;
  performedById: string;
  performedByName: string;
  targetUserId: string;
  targetName: string;
  targetEmail: string;
  action: UserManagementAction;
  timestamp: string;
}

export interface DevelopmentUserStore {
  version: number;
  users: StoredUser[];
  sessions: StoredSession[];
  activityLog: ActivityLogEntry[];
  tournaments: Array<Tournament & { deletedAt: string | null }>;
  tournamentActivityLog: TournamentActivityLogEntry[];
  teams: Array<Team & { deletedAt: string | null }>;
  teamMemberships: TeamMembership[];
  teamActivityLog: TeamActivityLogEntry[];
  players: Array<Player & { deletedAt: string | null }>;
  playerActivityLog: PlayerActivityLogEntry[];
}

export class UserStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserStoreUnavailableError";
  }
}

const storedUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  username: z.string(),
  email: z.string(),
  mobileNumber: z.string(),
  role: z.enum(["SUPER_ADMIN", "ADMIN"]),
  profileImage: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  passwordHash: z.string(),
  deletedAt: z.string().optional(),
});

const storeSchema = z.object({
  version: z.number(),
  users: z.array(storedUserSchema),
  sessions: z.array(z.object({
    id: z.string(), userId: z.string(), createdAt: z.string(), expiresAt: z.string(), revokedAt: z.string().nullable(),
  })),
  activityLog: z.array(z.object({
    id: z.string(), performedById: z.string(), performedByName: z.string(), targetUserId: z.string(),
    targetName: z.string(), targetEmail: z.string(), action: z.enum([
      "USER_CREATED", "USER_UPDATED", "ROLE_CHANGED", "USER_ACTIVATED", "USER_DEACTIVATED", "PASSWORD_RESET", "USER_DELETED",
    ]), timestamp: z.string(),
  })),
  tournaments: z.array(z.object({
    id: z.string(), tournamentName: z.string(), tournamentCode: z.string(), seasonNumber: z.number(),
    tournamentLogo: z.string().nullable(), description: z.string(), startDate: z.string(), endDate: z.string(),
    registrationStartDate: z.string(), registrationEndDate: z.string(), venue: z.string(), city: z.string(),
    state: z.string(), country: z.string(), totalTeams: z.number(), totalOvers: z.number(),
    matchFormat: z.enum(["T10", "T20", "CUSTOM"]), customOvers: z.number().nullable(),
    maximumPlayingXI: z.number(), maximumSubstitutePlayers: z.number(),
    tournamentStatus: z.enum(["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]),
    visibility: z.enum(["PRIVATE", "PUBLIC"]),
    pointsConfiguration: z.object({ winPoints: z.number(), tiePoints: z.number(), noResultPoints: z.number(), lossPoints: z.number(), nrrEnabled: z.boolean(), superOverEnabled: z.boolean() }),
    createdBy: z.string(), createdAt: z.string(), updatedAt: z.string(), archivedAt: z.string().nullable(), deletedAt: z.string().nullable(),
  })).default([]),
  tournamentActivityLog: z.array(z.object({
    id: z.string(), action: z.enum(["TOURNAMENT_CREATED", "TOURNAMENT_UPDATED", "TOURNAMENT_PUBLISHED", "TOURNAMENT_UNPUBLISHED", "TOURNAMENT_ARCHIVED", "TOURNAMENT_STATUS_CHANGED", "TOURNAMENT_DELETED"]),
    tournamentId: z.string(), tournamentName: z.string(), performedById: z.string(), performedByName: z.string(), timestamp: z.string(),
  })).default([]),
  teams: z.array(z.object({
    id: z.string().uuid(), tournamentId: z.string().uuid(), teamName: z.string(), shortName: z.string(), teamCode: z.string(),
    teamLogo: z.string().nullable(), teamDescription: z.string(), teamCaptainId: z.string().uuid().nullable(), teamViceCaptainId: z.string().uuid().nullable(),
    homeVenue: z.string(), jerseyPrimaryColor: z.string(), jerseySecondaryColor: z.string(), teamStatus: z.enum(["ACTIVE", "INACTIVE"]),
    createdAt: z.string(), updatedAt: z.string(), deletedAt: z.string().nullable(),
  })).default([]),
  teamMemberships: z.array(z.object({
    id: z.string().uuid(), tournamentId: z.string().uuid(), teamId: z.string().uuid(), playerId: z.string().uuid(), jerseyNumber: z.number().int(),
    playingRole: z.enum(["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]), membershipStatus: z.enum(["ACTIVE", "INACTIVE", "RELEASED"]),
    joinedAt: z.string(), createdAt: z.string(), updatedAt: z.string(), availability: z.enum(["AVAILABLE", "UNAVAILABLE", "INJURED", "RETIRED"]).default("AVAILABLE"),
  })).default([]),
  teamActivityLog: z.array(z.object({
    id: z.string().uuid(), action: z.enum(["TEAM_CREATED", "TEAM_UPDATED", "TEAM_STATUS_CHANGED", "TEAM_DELETED", "MEMBERSHIP_ASSIGNED", "MEMBERSHIP_UPDATED", "MEMBERSHIP_RELEASED", "MEMBERSHIP_TRANSFERRED", "LEADERSHIP_UPDATED"]),
    teamId: z.string().uuid(), teamName: z.string(), tournamentId: z.string().uuid(), performedById: z.string().uuid(), performedByName: z.string(), timestamp: z.string(),
  })).default([]),
  players: z.array(z.object({
    id: z.string().uuid(), playerCode: z.string(), fullName: z.string(), displayName: z.string(), profileImage: z.string().nullable(), dateOfBirth: z.string().nullable(),
    mobileNumber: z.string().nullable(), email: z.string().nullable(), city: z.string(), playerRole: z.enum(["BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]),
    battingStyle: z.enum(["RIGHT_HANDED", "LEFT_HANDED"]), bowlingStyle: z.enum(["RIGHT_ARM_FAST", "RIGHT_ARM_MEDIUM", "RIGHT_ARM_SPIN", "LEFT_ARM_FAST", "LEFT_ARM_MEDIUM", "LEFT_ARM_SPIN", "NONE", "OTHER"]),
    playingSkills: z.array(z.enum(["BATTING", "BOWLING", "FIELDING", "WICKET_KEEPING", "CAPTAINCY"])), biography: z.string(), playerStatus: z.enum(["ACTIVE", "INACTIVE"]),
    createdAt: z.string(), updatedAt: z.string(), deletedAt: z.string().nullable(),
  })).default([]),
  playerActivityLog: z.array(z.object({ id: z.string().uuid(), action: z.enum(["PLAYER_CREATED", "PLAYER_UPDATED", "PLAYER_STATUS_CHANGED", "PLAYER_DELETED"]), playerId: z.string().uuid(), playerName: z.string(), performedById: z.string().uuid(), performedByName: z.string(), timestamp: z.string() })).default([]),
});

interface DevelopmentUserStoreCache {
  operationQueue: Promise<void>;
}

declare global {
  // The queue is shared across Next.js hot reloads in the development process.
  var aplDevelopmentUserStoreCache: DevelopmentUserStoreCache | undefined;
}

const storeCache = globalThis.aplDevelopmentUserStoreCache ?? { operationQueue: Promise.resolve() };
globalThis.aplDevelopmentUserStoreCache = storeCache;

function getStoreFilePath(): string {
  return process.env.APL_USER_MANAGEMENT_DATA_FILE
    ? resolve(process.env.APL_USER_MANAGEMENT_DATA_FILE)
    : join(process.cwd(), ".local-data", "development-user-store.json");
}

function assertDevelopmentStoreAllowed(): void {
  if (process.env.NODE_ENV === "production") {
    throw new UserStoreUnavailableError("The file-backed user repository is development-only. Configure a production database repository before deployment.");
  }
}

function enqueueStoreOperation<Result>(operation: () => Promise<Result>): Promise<Result> {
  const operationResult = storeCache.operationQueue.then(operation, operation);
  storeCache.operationQueue = operationResult.then(() => undefined, () => undefined);
  return operationResult;
}

async function createInitialStore(): Promise<DevelopmentUserStore> {
  const bootstrapInput = createUserSchema.safeParse({
    fullName: process.env.INITIAL_SUPER_ADMIN_FULL_NAME,
    username: process.env.INITIAL_SUPER_ADMIN_USERNAME,
    email: process.env.INITIAL_SUPER_ADMIN_EMAIL,
    mobileNumber: process.env.INITIAL_SUPER_ADMIN_MOBILE_NUMBER,
    password: process.env.INITIAL_SUPER_ADMIN_PASSWORD,
    confirmPassword: process.env.INITIAL_SUPER_ADMIN_PASSWORD,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
  });

  if (!bootstrapInput.success) {
    throw new UserStoreUnavailableError("The development user store is not initialized. Configure the INITIAL_SUPER_ADMIN_* values in .env.local and restart the server.");
  }

  const { password, confirmPassword: _confirmPassword, ...superAdminDetails } = bootstrapInput.data;
  void _confirmPassword;
  const now = new Date().toISOString();
  const superAdmin: StoredUser = {
    ...superAdminDetails,
    id: randomUUID(),
    passwordHash: await bcrypt.hash(password, PASSWORD_HASH_ROUNDS),
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };

  return { version: STORE_VERSION, users: [superAdmin], sessions: [], activityLog: [], tournaments: [], tournamentActivityLog: [], teams: [], teamMemberships: [], teamActivityLog: [], players: [], playerActivityLog: [] };
}

async function writeStoreUnsafe(store: DevelopmentUserStore): Promise<void> {
  const filePath = getStoreFilePath();
  const temporaryFilePath = `${filePath}.${randomUUID()}.tmp`;
  await mkdir(dirname(filePath), { recursive: true });

  try {
    await writeFile(temporaryFilePath, JSON.stringify(store, null, 2), { encoding: "utf8", mode: 0o600 });
    await rename(temporaryFilePath, filePath);
  } catch {
    await rm(temporaryFilePath, { force: true }).catch(() => undefined);
    throw new UserStoreUnavailableError("Could not persist the development user store.");
  }
}

async function loadStoreUnsafe(): Promise<DevelopmentUserStore> {
  assertDevelopmentStoreAllowed();

  try {
    const contents = await readFile(getStoreFilePath(), "utf8");
    const parsedStore = storeSchema.safeParse(JSON.parse(contents));

    if (!parsedStore.success || parsedStore.data.version !== STORE_VERSION) {
      throw new UserStoreUnavailableError("The development user store has an unsupported or invalid format.");
    }

    return parsedStore.data;
  } catch (error) {
    if (error instanceof UserStoreUnavailableError) throw error;
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      const initialStore = await createInitialStore();
      await writeStoreUnsafe(initialStore);
      return initialStore;
    }

    throw new UserStoreUnavailableError("Could not read the development user store.");
  }
}

export function readDevelopmentUserStore<Result>(reader: (store: DevelopmentUserStore) => Result | Promise<Result>): Promise<Result> {
  return enqueueStoreOperation(async () => {
    const store = await loadStoreUnsafe();
    return structuredClone(await reader(store));
  });
}

export function updateDevelopmentUserStore<Result>(update: (store: DevelopmentUserStore) => Result | Promise<Result>): Promise<Result> {
  return enqueueStoreOperation(async () => {
    const store = await loadStoreUnsafe();
    const result = await update(store);
    await writeStoreUnsafe(store);
    return structuredClone(result);
  });
}

export function createActivityLogEntry(
  actor: Pick<User, "id" | "fullName">,
  target: Pick<User, "id" | "fullName" | "email">,
  action: UserManagementAction,
): ActivityLogEntry {
  return {
    id: randomUUID(),
    performedById: actor.id,
    performedByName: actor.fullName,
    targetUserId: target.id,
    targetName: target.fullName,
    targetEmail: target.email,
    action,
    timestamp: new Date().toISOString(),
  };
}

export function getActiveSuperAdminCount(users: StoredUser[]): number {
  return users.filter((user) => !user.deletedAt && user.role === "SUPER_ADMIN" && user.status === "ACTIVE").length;
}

export function getPublicUser(storedUser: StoredUser): User {
  const { passwordHash: _passwordHash, deletedAt: _deletedAt, ...publicUser } = storedUser;
  void _passwordHash;
  void _deletedAt;
  return publicUser;
}

export type { UserRole, UserStatus };
