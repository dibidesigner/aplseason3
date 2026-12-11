import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTournamentSchema } from "@/features/tournament-management/validations/tournament.validation";

const authorization = vi.hoisted(() => ({ authorizeAdmin: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/authorizeAdmin", () => authorization);
let temporaryDirectory: string;
function dateOffset(offset: number) { const date = new Date(); date.setUTCDate(date.getUTCDate() + offset); return date.toISOString().slice(0, 10); }
function tournamentInput() { return createTournamentSchema.parse({ tournamentName: "Team API Season", tournamentCode: "TAPI-S3", seasonNumber: 3, tournamentLogo: null, description: "Test season", startDate: dateOffset(4), endDate: dateOffset(8), registrationStartDate: dateOffset(0), registrationEndDate: dateOffset(2), venue: "APL Ground", city: "Kolkata", state: "WB", country: "India", totalTeams: 4, totalOvers: 20, matchFormat: "T20", customOvers: null, maximumPlayingXI: 11, maximumSubstitutePlayers: 4, tournamentStatus: "DRAFT", visibility: "PRIVATE", pointsConfiguration: { winPoints: 2, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false } }); }
function teamInput(tournamentId: string) { return { tournamentId, teamName: "API Royals", shortName: "Royals", teamCode: "AR", teamLogo: null, teamDescription: "", teamCaptainId: null, teamViceCaptainId: null, homeVenue: "", jerseyPrimaryColor: "#10243A", jerseySecondaryColor: "#1976D2", teamStatus: "ACTIVE" }; }

describe("team list/create API authorization", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-team-api-")); vi.stubEnv("NODE_ENV", "test"); vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "store.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "Team API Admin"); vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "team-api-root"); vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "team-api-root@example.test"); vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550101"); vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "TeamApiBootstrap1!");
    authorization.authorizeAdmin.mockReset(); vi.resetModules();
  });
  afterEach(async () => { vi.unstubAllEnvs(); await rm(temporaryDirectory, { recursive: true, force: true }); });

  it("allows admins to read, restricts writes, validates creates and uses the shared repository", async () => {
    const userRepository = await import("@/server/repositories/userRepository");
    const [superAdmin] = (await userRepository.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    const tournamentRepository = await import("@/server/repositories/tournamentRepository"); const tournament = await tournamentRepository.createTournament(tournamentInput(), superAdmin);
    const admin = { ...superAdmin, id: crypto.randomUUID(), role: "ADMIN" as const };
    authorization.authorizeAdmin.mockResolvedValue({ authorized: true, user: admin });
    const route = await import("./route");
    expect((await route.GET(new Request("http://localhost/api/teams"))).status).toBe(200);
    const body = teamInput(tournament.id);
    expect((await route.POST(new Request("http://localhost/api/teams", { method: "POST", body: JSON.stringify(body) }))).status).toBe(403);
    authorization.authorizeAdmin.mockResolvedValue({ authorized: true, user: superAdmin });
    expect((await route.POST(new Request("http://localhost/api/teams", { method: "POST", body: JSON.stringify({ ...body, teamName: "x" }) }))).status).toBe(400);
    const created = await route.POST(new Request("http://localhost/api/teams", { method: "POST", body: JSON.stringify(body) }));
    expect(created.status).toBe(201);
    const createdData = (await created.clone().json()).data;
    const squadRoute = await import("@/app/api/teams/[teamId]/squad/route");
    expect((await squadRoute.GET(new Request(`http://localhost/api/teams/${createdData.id}/squad`), { params: Promise.resolve({ teamId: createdData.id }) })).status).toBe(200);
    const playerRepository = await import("@/server/repositories/playerRepository");
    const player = await playerRepository.createPlayer({ fullName: "Squad Player", displayName: "Squad Player", playerCode: "SQUAD-1", profileImage: null, dateOfBirth: null, mobileNumber: null, email: null, city: "Kolkata", playerRole: "BATSMAN", battingStyle: "RIGHT_HANDED", bowlingStyle: "NONE", playingSkills: ["BATTING"], biography: "", playerStatus: "ACTIVE" }, superAdmin);
    const assignment = await squadRoute.POST(new Request(`http://localhost/api/teams/${createdData.id}/squad`, { method: "POST", body: JSON.stringify({ playerId: player.id, jerseyNumber: 7, playingRole: "BATTER" }) }), { params: Promise.resolve({ teamId: createdData.id }) });
    expect(assignment.status).toBe(201);
    const duplicateAssignment = await squadRoute.POST(new Request(`http://localhost/api/teams/${createdData.id}/squad`, { method: "POST", body: JSON.stringify({ playerId: player.id, jerseyNumber: 7, playingRole: "BATTER" }) }), { params: Promise.resolve({ teamId: createdData.id }) });
    expect(duplicateAssignment.status).toBe(409);
    const list = await route.GET(new Request("http://localhost/api/teams?search=royals"));
    expect((await list.json()).data.teams).toHaveLength(1);
    const duplicate = await route.POST(new Request("http://localhost/api/teams", { method: "POST", body: JSON.stringify(body) }));
    expect(duplicate.status).toBe(409);
  });
});
