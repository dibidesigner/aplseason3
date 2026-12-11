import "server-only";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import type { User, UserListFilters } from "@/features/user-management/types/user.types";
import type { CreateUserInput, UpdateUserInput } from "@/features/user-management/validations/user.validation";
import { developmentUserRepository } from "@/server/repositories/userRepository";
import { DuplicateUserError, SelfManagementNotAllowedError, UserNotFoundError } from "@/server/errors/userManagementErrors";

const PASSWORD_HASH_ROUNDS = 12;
let dummyPasswordHashPromise: Promise<string> | null = null;

function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHashPromise ??= bcrypt.hash(randomBytes(32).toString("hex"), PASSWORD_HASH_ROUNDS);
  return dummyPasswordHashPromise;
}

export function getAllUsers(filters: UserListFilters) {
  return developmentUserRepository.getAllUsers(filters);
}

export async function getUserById(userId: string): Promise<User> {
  const user = await developmentUserRepository.getUserById(userId);
  if (!user) throw new UserNotFoundError();
  return user;
}

export async function createUser(input: CreateUserInput, actor: User): Promise<User> {
  if (await developmentUserRepository.checkDuplicateUsername(input.username)) throw new DuplicateUserError("username");
  if (await developmentUserRepository.checkDuplicateEmail(input.email)) throw new DuplicateUserError("email");

  const { password, confirmPassword: _confirmPassword } = input;
  void _confirmPassword;
  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

  return developmentUserRepository.createUser({
    fullName: input.fullName,
    username: input.username,
    email: input.email,
    mobileNumber: input.mobileNumber,
    role: input.role,
    status: input.status,
    passwordHash,
    profileImage: null,
    lastLoginAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }, actor);
}

export async function updateUser(userId: string, input: UpdateUserInput, actor: User): Promise<User> {
  if (input.status === "INACTIVE" && userId === actor.id) {
    throw new SelfManagementNotAllowedError("deactivate");
  }
  if (input.username && await developmentUserRepository.checkDuplicateUsername(input.username, userId)) throw new DuplicateUserError("username");
  if (input.email && await developmentUserRepository.checkDuplicateEmail(input.email, userId)) throw new DuplicateUserError("email");
  return developmentUserRepository.updateUserDetails(userId, input, actor);
}

export async function changeUserStatus(userId: string, status: "ACTIVE" | "INACTIVE", actor: User): Promise<User> {
  if (status === "INACTIVE" && userId === actor.id) {
    throw new SelfManagementNotAllowedError("deactivate");
  }
  return developmentUserRepository.changeUserStatus(userId, status, actor);
}

export async function deleteUser(userId: string, actor: User): Promise<void> {
  if (userId === actor.id) throw new SelfManagementNotAllowedError("delete");
  await developmentUserRepository.softDeleteUser(userId, actor);
}

export async function resetUserPassword(userId: string, newPassword: string, actor: User): Promise<void> {
  const passwordHash = await bcrypt.hash(newPassword, PASSWORD_HASH_ROUNDS);
  await developmentUserRepository.updateUserPasswordHash(userId, passwordHash, actor);
}

export async function authenticateAdminUser(identifier: string, password: string): Promise<User | null> {
  const storedUser = await developmentUserRepository.getUserWithPasswordByIdentifier(identifier);
  const passwordHash = storedUser?.passwordHash ?? await getDummyPasswordHash();
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!storedUser || storedUser.status !== "ACTIVE" || !passwordMatches) return null;

  return developmentUserRepository.recordSuccessfulLogin(storedUser.id);
}
