import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authorization = vi.hoisted(() => ({ authorizeAdmin: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/authorizeAdmin", () => authorization);

let temporaryDirectory: string;
function dateOffset(offset: number) { const date = new Date(); date.setUTCDate(date.getUTCDate() + offset); return date.toISOString().slice(0, 10); }

function tournamentRequestBody() {
  return {
    tournamentName: "APL Season 3",
    tournamentCode: "APL-S3",
    seasonNumber: 3,
    tournamentLogo: null,
    description: "APL Season 3 tournament",
    startDate: dateOffset(2),
    endDate: dateOffset(5),
    registrationStartDate: dateOffset(0),
    registrationEndDate: dateOffset(1),
    venue: "APL Community Ground",
    city: "Riverside",
    state: "West Bengal",
    country: "India",
    totalTeams: 4,
    totalOvers: 20,
    matchFormat: "T20",
    customOvers: null,
    maximumPlayingXI: 11,
    maximumSubstitutePlayers: 4,
    tournamentStatus: "DRAFT",
    visibility: "PRIVATE",
    pointsConfiguration: { winPoints: 2, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false },
  };
}

describe("tournament API authorization and public visibility", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-tournament-api-"));
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "store.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "Tournament API Admin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "tournament-api-admin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "tournament-api-admin@example.test");
    vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550100");
    vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "TournamentApiBootstrap1!");
    authorization.authorizeAdmin.mockReset();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("allows admins to read but only SUPER_ADMIN to write, and only exposes public published tournaments", async () => {
    vi.resetModules();
    const users = await import("@/server/repositories/userRepository");
    const [superAdmin] = (await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    const regularAdmin = { ...superAdmin, id: "admin-user", role: "ADMIN" as const };
    authorization.authorizeAdmin.mockResolvedValue({ authorized: true, user: regularAdmin });
    const tournamentsRoute = await import("./route");
    const listResponse = await tournamentsRoute.GET(new Request("http://localhost/api/tournaments"));
    expect(listResponse.status).toBe(200);
    const forbiddenResponse = await tournamentsRoute.POST(new Request("http://localhost/api/tournaments", { method: "POST", body: JSON.stringify(tournamentRequestBody()) }));
    expect(forbiddenResponse.status).toBe(403);

    authorization.authorizeAdmin.mockResolvedValue({ authorized: true, user: superAdmin });
    const createResponse = await tournamentsRoute.POST(new Request("http://localhost/api/tournaments", { method: "POST", body: JSON.stringify(tournamentRequestBody()) }));
    expect(createResponse.status).toBe(201);
    const createdPayload = await createResponse.json();
    const tournamentId = createdPayload.data.id as string;

    const publicList = await (await import("../public/tournaments/route")).GET(new Request("http://localhost/api/public/tournaments"));
    expect((await publicList.json()).data.tournaments).toEqual([]);
    const privateDetails = await (await import("../public/tournaments/[tournamentId]/route")).GET(new Request("http://localhost/api/public/tournaments/id"), { params: Promise.resolve({ tournamentId }) });
    expect(privateDetails.status).toBe(404);

    const publishResponse = await (await import("./[tournamentId]/publish/route")).POST(new Request(`http://localhost/api/tournaments/${tournamentId}/publish`, { method: "POST" }), { params: Promise.resolve({ tournamentId }) });
    expect(publishResponse.status).toBe(200);
    const publicDetails = await (await import("../public/tournaments/[tournamentId]/route")).GET(new Request(`http://localhost/api/public/tournaments/${tournamentId}`), { params: Promise.resolve({ tournamentId }) });
    expect((await publicDetails.json()).data).toMatchObject({ id: tournamentId, visibility: "PUBLIC", tournamentStatus: "UPCOMING" });
  });
});
