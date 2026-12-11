import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authorization = vi.hoisted(() => ({ authorizeSuperAdmin: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/authorizeSuperAdmin", () => authorization);

let temporaryDirectory: string;

describe("/api/users", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-users-api-"));
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "users.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "API Super Admin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "api-superadmin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "api-superadmin@example.test");
    vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550100");
    vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "ApiBootstrapPassword1!");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
    authorization.authorizeSuperAdmin.mockReset();
  });

  it("rejects requests without SUPER_ADMIN authorization", async () => {
    authorization.authorizeSuperAdmin.mockResolvedValue({ authorized: false, status: 403, code: "FORBIDDEN", message: "SUPER_ADMIN access is required." });
    const { GET } = await import("./route");
    const response = await GET(new Request("http://localhost/api/users"));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ success: false, error: { code: "FORBIDDEN" } });
  });

  it("lists users and creates users through the protected API", async () => {
    const repository = await import("@/server/repositories/userRepository");
    const [actor] = (await repository.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    authorization.authorizeSuperAdmin.mockResolvedValue({ authorized: true, user: actor });
    const { GET, POST } = await import("./route");

    const listResponse = await GET(new Request("http://localhost/api/users?page=1&pageSize=10"));
    expect(listResponse.status).toBe(200);
    expect(await listResponse.json()).toMatchObject({ success: true, data: { users: [{ username: "api-superadmin" }] } });

    const createResponse = await POST(new Request("http://localhost/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "New API Admin", username: "new-api-admin", email: "new-admin@example.test", mobileNumber: "+14155550101",
        password: "ApiAdminPassword1!", confirmPassword: "ApiAdminPassword1!", role: "ADMIN", status: "ACTIVE",
      }),
    }));
    expect(createResponse.status).toBe(201);
    const createdPayload = await createResponse.json();
    expect(createdPayload).toMatchObject({ success: true, data: { username: "new-api-admin", role: "ADMIN" } });
    expect(createdPayload.data).not.toHaveProperty("passwordHash");
  });
});
