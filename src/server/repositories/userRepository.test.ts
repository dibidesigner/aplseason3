import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

let temporaryDirectory: string;

async function loadRepository() {
  vi.resetModules();
  return {
    users: await import("./userRepository"),
    sessions: await import("./sessionRepository"),
    errors: await import("@/server/errors/userManagementErrors"),
  };
}

describe("development user repository", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-user-management-"));
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "users.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "Test Super Admin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "test-superadmin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "superadmin@example.test");
    vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550100");
    vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "BootstrapPassword1!");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("initializes only the explicitly configured super admin and returns no password hash", async () => {
    const { users } = await loadRepository();
    const result = await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" });
    expect(result.users).toHaveLength(1);
    expect(result.users[0]).toMatchObject({ username: "test-superadmin", role: "SUPER_ADMIN", status: "ACTIVE" });
    expect(result.users[0]).not.toHaveProperty("passwordHash");
  });

  it("fails with a clear configuration error when bootstrap credentials are missing", async () => {
    vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "");
    const { readDevelopmentUserStore } = await import("./developmentUserStore");
    await expect(readDevelopmentUserStore((store) => store.users)).rejects.toThrow("Configure the INITIAL_SUPER_ADMIN_* values in .env.local");
  });

  it("prevents deactivating the final active super admin", async () => {
    const { users, errors } = await loadRepository();
    const [actor] = (await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    await expect(users.changeUserStatus(actor.id, "INACTIVE", actor)).rejects.toBeInstanceOf(errors.LastActiveSuperAdminError);
  });

  it("revokes sessions on deactivation and records an activity entry", async () => {
    const { users, sessions } = await loadRepository();
    const [actor] = (await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    await sessions.createSession({ id: "test-session", userId: actor.id, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString(), revokedAt: null });
    await users.createUser({
      fullName: "Second Admin", username: "second-admin", email: "second@example.test", mobileNumber: "+14155550101",
      role: "SUPER_ADMIN", status: "ACTIVE", profileImage: null, lastLoginAt: null, createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(), passwordHash: "test-hash",
    }, actor);
    await users.changeUserStatus(actor.id, "INACTIVE", actor);
    expect(await sessions.getSessionById("test-session")).toMatchObject({ revokedAt: expect.any(String) });
    const { getRecentActivityLog } = await import("./activityLogRepository");
    expect(await getRecentActivityLog(1)).toMatchObject([{ action: "USER_DEACTIVATED", targetUserId: actor.id }]);
  });
});
