import "server-only";

import { randomUUID } from "node:crypto";
import type { User, UserListFilters, UserStatus } from "@/features/user-management/types/user.types";
import {
  createActivityLogEntry,
  getActiveSuperAdminCount,
  getPublicUser,
  readDevelopmentUserStore,
  updateDevelopmentUserStore,
  type StoredUser,
} from "@/server/repositories/developmentUserStore";
import { DuplicateUserError, LastActiveSuperAdminError, UserNotFoundError } from "@/server/errors/userManagementErrors";

type EditableUserFields = Pick<User, "fullName" | "username" | "email" | "mobileNumber" | "role" | "status">;

async function assertNoDuplicateAccount(identifier: "email" | "username", value: string, excludedUserId?: string): Promise<void> {
  await readDevelopmentUserStore((store) => {
    const normalizedValue = value.toLowerCase();
    const duplicate = store.users.find((user) => !user.deletedAt && user.id !== excludedUserId && user[identifier].toLowerCase() === normalizedValue);
    if (duplicate) throw new DuplicateUserError(identifier);
  });
}

export async function getAllUsers(filters: UserListFilters): Promise<{
  users: User[];
  pagination: { page: number; pageSize: number; totalUsers: number; totalPages: number };
  statistics: { totalUsers: number; activeUsers: number; inactiveUsers: number; superAdmins: number };
}> {
  return readDevelopmentUserStore((store) => {
    const allUsers = store.users.filter((user) => !user.deletedAt);
    const searchTerm = filters.search.toLowerCase();
    const filteredUsers = allUsers.filter((user) => {
      const matchesSearch = !searchTerm || [user.fullName, user.username, user.email].some((value) => value.toLowerCase().includes(searchTerm));
      const matchesRole = filters.role === "ALL" || user.role === filters.role;
      const matchesStatus = filters.status === "ALL" || user.status === filters.status;
      return matchesSearch && matchesRole && matchesStatus;
    });

    filteredUsers.sort((firstUser, secondUser) => {
      const firstValue = firstUser[filters.sortBy] ?? "";
      const secondValue = secondUser[filters.sortBy] ?? "";
      const comparison = String(firstValue).localeCompare(String(secondValue), undefined, { sensitivity: "base" });
      return filters.sortOrder === "asc" ? comparison : -comparison;
    });

    const totalUsers = filteredUsers.length;
    const startIndex = (filters.page - 1) * filters.pageSize;
    return {
      users: filteredUsers.slice(startIndex, startIndex + filters.pageSize).map(getPublicUser),
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        totalUsers,
        totalPages: Math.max(1, Math.ceil(totalUsers / filters.pageSize)),
      },
      statistics: {
        totalUsers: allUsers.length,
        activeUsers: allUsers.filter((user) => user.status === "ACTIVE").length,
        inactiveUsers: allUsers.filter((user) => user.status === "INACTIVE").length,
        superAdmins: allUsers.filter((user) => user.role === "SUPER_ADMIN").length,
      },
    };
  });
}

export async function getUserById(userId: string): Promise<User | null> {
  return readDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt);
    return user ? getPublicUser(user) : null;
  });
}

export async function getUserWithPasswordByIdentifier(identifier: string): Promise<StoredUser | null> {
  const normalizedIdentifier = identifier.toLowerCase();
  return readDevelopmentUserStore((store) => store.users.find((user) =>
    !user.deletedAt && (user.email.toLowerCase() === normalizedIdentifier || user.username.toLowerCase() === normalizedIdentifier),
  ) ?? null);
}

export async function checkDuplicateEmail(email: string, excludedUserId?: string): Promise<boolean> {
  try {
    await assertNoDuplicateAccount("email", email, excludedUserId);
    return false;
  } catch (error) {
    if (error instanceof DuplicateUserError) return true;
    throw error;
  }
}

export async function checkDuplicateUsername(username: string, excludedUserId?: string): Promise<boolean> {
  try {
    await assertNoDuplicateAccount("username", username, excludedUserId);
    return false;
  } catch (error) {
    if (error instanceof DuplicateUserError) return true;
    throw error;
  }
}

export async function createUser(
  userDetails: Omit<StoredUser, "id">,
  actor: User,
): Promise<User> {
  return updateDevelopmentUserStore((store) => {
    const duplicateEmail = store.users.some((user) => !user.deletedAt && user.email.toLowerCase() === userDetails.email.toLowerCase());
    if (duplicateEmail) throw new DuplicateUserError("email");

    const duplicateUsername = store.users.some((user) => !user.deletedAt && user.username.toLowerCase() === userDetails.username.toLowerCase());
    if (duplicateUsername) throw new DuplicateUserError("username");

    const newUser: StoredUser = { ...userDetails, id: randomUUID() };
    store.users.push(newUser);
    store.activityLog.push(createActivityLogEntry(actor, newUser, "USER_CREATED"));
    return getPublicUser(newUser);
  });
}

export async function updateUserDetails(userId: string, changes: Partial<EditableUserFields>, actor: User): Promise<User> {
  return updateDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt);
    if (!user) throw new UserNotFoundError();

    if (changes.email && store.users.some((storedUser) => !storedUser.deletedAt && storedUser.id !== userId && storedUser.email.toLowerCase() === changes.email?.toLowerCase())) {
      throw new DuplicateUserError("email");
    }
    if (changes.username && store.users.some((storedUser) => !storedUser.deletedAt && storedUser.id !== userId && storedUser.username.toLowerCase() === changes.username?.toLowerCase())) {
      throw new DuplicateUserError("username");
    }

    const roleChanged = changes.role !== undefined && changes.role !== user.role;
    const statusChanged = changes.status !== undefined && changes.status !== user.status;
    const removesLastActiveSuperAdmin = user.role === "SUPER_ADMIN" && user.status === "ACTIVE" &&
      ((roleChanged && changes.role !== "SUPER_ADMIN") || (statusChanged && changes.status !== "ACTIVE"));

    if (removesLastActiveSuperAdmin && getActiveSuperAdminCount(store.users) <= 1) {
      throw new LastActiveSuperAdminError();
    }

    Object.assign(user, changes, { updatedAt: new Date().toISOString() });
    const activityEvents = [createActivityLogEntry(actor, user, "USER_UPDATED")];
    if (roleChanged) activityEvents.push(createActivityLogEntry(actor, user, "ROLE_CHANGED"));
    if (statusChanged) activityEvents.push(createActivityLogEntry(actor, user, changes.status === "ACTIVE" ? "USER_ACTIVATED" : "USER_DEACTIVATED"));
    store.activityLog.push(...activityEvents);

    if ((statusChanged && user.status === "INACTIVE") || roleChanged) {
      revokeUserSessionsInStore(store, user.id);
    }

    return getPublicUser(user);
  });
}

export async function changeUserStatus(userId: string, status: UserStatus, actor: User): Promise<User> {
  return updateDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt);
    if (!user) throw new UserNotFoundError();
    if (user.status === status) return getPublicUser(user);

    if (user.role === "SUPER_ADMIN" && user.status === "ACTIVE" && status === "INACTIVE" && getActiveSuperAdminCount(store.users) <= 1) {
      throw new LastActiveSuperAdminError();
    }

    user.status = status;
    user.updatedAt = new Date().toISOString();
    const action = status === "ACTIVE" ? "USER_ACTIVATED" : "USER_DEACTIVATED";
    store.activityLog.push(createActivityLogEntry(actor, user, action));
    if (status === "INACTIVE") revokeUserSessionsInStore(store, user.id);
    return getPublicUser(user);
  });
}

export async function softDeleteUser(userId: string, actor: User): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt);
    if (!user) throw new UserNotFoundError();

    if (user.role === "SUPER_ADMIN" && user.status === "ACTIVE" && getActiveSuperAdminCount(store.users) <= 1) {
      throw new LastActiveSuperAdminError();
    }

    user.status = "INACTIVE";
    user.deletedAt = new Date().toISOString();
    user.updatedAt = user.deletedAt;
    store.activityLog.push(createActivityLogEntry(actor, user, "USER_DELETED"));
    revokeUserSessionsInStore(store, user.id);
  });
}

export async function updateUserPasswordHash(userId: string, passwordHash: string, actor: User): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt);
    if (!user) throw new UserNotFoundError();
    user.passwordHash = passwordHash;
    user.updatedAt = new Date().toISOString();
    store.activityLog.push(createActivityLogEntry(actor, user, "PASSWORD_RESET"));
    revokeUserSessionsInStore(store, user.id);
  });
}

export async function recordSuccessfulLogin(userId: string): Promise<User> {
  return updateDevelopmentUserStore((store) => {
    const user = store.users.find((storedUser) => storedUser.id === userId && !storedUser.deletedAt && storedUser.status === "ACTIVE");
    if (!user) throw new UserNotFoundError();
    user.lastLoginAt = new Date().toISOString();
    return getPublicUser(user);
  });
}

export function countActiveSuperAdmins(): Promise<number> {
  return readDevelopmentUserStore((store) => getActiveSuperAdminCount(store.users));
}

/** Persistence contract consumed by services; production can provide a MongoDB-backed adapter. */
export interface UserRepositoryContract {
  getAllUsers: typeof getAllUsers;
  getUserById: typeof getUserById;
  getUserWithPasswordByIdentifier: typeof getUserWithPasswordByIdentifier;
  checkDuplicateEmail: typeof checkDuplicateEmail;
  checkDuplicateUsername: typeof checkDuplicateUsername;
  createUser: typeof createUser;
  updateUserDetails: typeof updateUserDetails;
  changeUserStatus: typeof changeUserStatus;
  softDeleteUser: typeof softDeleteUser;
  updateUserPasswordHash: typeof updateUserPasswordHash;
  recordSuccessfulLogin: typeof recordSuccessfulLogin;
}

export const developmentUserRepository: UserRepositoryContract = {
  getAllUsers,
  getUserById,
  getUserWithPasswordByIdentifier,
  checkDuplicateEmail,
  checkDuplicateUsername,
  createUser,
  updateUserDetails,
  changeUserStatus,
  softDeleteUser,
  updateUserPasswordHash,
  recordSuccessfulLogin,
};

function revokeUserSessionsInStore(store: { sessions: Array<{ userId: string; revokedAt: string | null }> }, userId: string): void {
  const revokedAt = new Date().toISOString();
  for (const session of store.sessions) {
    if (session.userId === userId && session.revokedAt === null) session.revokedAt = revokedAt;
  }
}

