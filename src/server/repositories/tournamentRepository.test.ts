import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTournamentSchema } from "@/features/tournament-management/validations/tournament.validation";

const dependencies = vi.hoisted(() => ({ getTournamentDependencyCounts: vi.fn(() => ({ teams: 0, matches: 0, unfinishedMatches: 0 })) }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/repositories/tournamentDependencyRepository", () => dependencies);

let temporaryDirectory: string;

function dateOffset(offset: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function createInput(overrides: Record<string, unknown> = {}) {
  return createTournamentSchema.parse({
    tournamentName: "APL Season 3",
    tournamentCode: "APL-S3",
    seasonNumber: 3,
    tournamentLogo: "",
    description: "Development tournament configuration",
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
    ...overrides,
  });
}

async function setupStore() {
  vi.resetModules();
  const users = await import("./userRepository");
  const actor = (await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users[0];
  return { actor, tournaments: await import("./tournamentRepository"), service: await import("../services/tournamentService") };
}

describe("tournament repository and service rules", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-tournaments-"));
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "store.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "Tournament Super Admin");
    vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "tournament-root");
    vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "tournament-root@example.test");
    vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550100");
    vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "TournamentBootstrap1!");
    dependencies.getTournamentDependencyCounts.mockReturnValue({ teams: 0, matches: 0, unfinishedMatches: 0 });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("creates, reads, updates, soft-deletes and audits a tournament", async () => {
    const { actor, tournaments, service } = await setupStore();
    const created = await tournaments.createTournament(createInput({ startDate: dateOffset(-1), endDate: dateOffset(2), registrationStartDate: dateOffset(-3), registrationEndDate: dateOffset(-2) }), actor);
    expect(await tournaments.getTournamentById(created.id)).toMatchObject({ id: created.id, tournamentName: "APL Season 3" });

    await new Promise((resolve) => setTimeout(resolve, 2));
    const updated = await service.updateTournament(created.id, { tournamentName: "APL Season 3 Championship" }, actor);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.updatedAt).not.toBe(created.updatedAt);

    const { deleteTournament, getTournamentById } = await import("./tournamentRepository");
    await deleteTournament(created.id, actor);
    expect(await getTournamentById(created.id)).toBeNull();
    const { getRecentTournamentActivityLog } = await import("./activityLogRepository");
    expect((await getRecentTournamentActivityLog(3)).map((event) => event.action)).toEqual(["TOURNAMENT_DELETED", "TOURNAMENT_UPDATED", "TOURNAMENT_CREATED"]);
  });

  it("publishes and unpublishes only eligible future tournaments and keeps private data out of public results", async () => {
    const { actor, tournaments } = await setupStore();
    const created = await tournaments.createTournament(createInput({ startDate: dateOffset(-1), endDate: dateOffset(2), registrationStartDate: dateOffset(-3), registrationEndDate: dateOffset(-2) }), actor);
    expect(await tournaments.getPublicTournamentById(created.id)).toBeNull();
    await expect(tournaments.publishTournament(created.id, actor)).rejects.toThrow("A tournament with a past start date cannot be published");

    const future = await tournaments.createTournament(createInput({ tournamentCode: "APL-S4", tournamentName: "APL Season 4", seasonNumber: 4 }), actor);
    const published = await tournaments.publishTournament(future.id, actor);
    expect(published).toMatchObject({ tournamentStatus: "UPCOMING", visibility: "PUBLIC" });
    expect(await tournaments.getPublicTournamentById(future.id)).toMatchObject({ id: future.id });
    await expect(tournaments.changeTournamentStatus(future.id, "ACTIVE", actor)).rejects.toThrow("cannot become active before its start date");
    await tournaments.unpublishTournament(future.id, actor);
    expect(await tournaments.getPublicTournamentById(future.id)).toBeNull();
  });

  it("allows eligible status transitions, completion and archive while rejecting invalid transitions", async () => {
    const { actor, tournaments } = await setupStore();
    const created = await tournaments.createTournament(createInput({ startDate: dateOffset(0), endDate: dateOffset(2), registrationEndDate: dateOffset(0) }), actor);
    await expect(tournaments.changeTournamentStatus(created.id, "COMPLETED", actor)).rejects.toThrow("cannot change from DRAFT to COMPLETED");
    await tournaments.publishTournament(created.id, actor);
    await tournaments.changeTournamentStatus(created.id, "ACTIVE", actor);
    dependencies.getTournamentDependencyCounts.mockReturnValue({ teams: 0, matches: 1, unfinishedMatches: 1 });
    await expect(tournaments.changeTournamentStatus(created.id, "COMPLETED", actor)).rejects.toThrow("while matches are unfinished");
    dependencies.getTournamentDependencyCounts.mockReturnValue({ teams: 0, matches: 1, unfinishedMatches: 0 });
    await tournaments.changeTournamentStatus(created.id, "COMPLETED", actor);
    const archived = await tournaments.archiveTournament(created.id, actor);
    expect(archived.archivedAt).toBeTruthy();
    await expect(tournaments.changeTournamentStatus(created.id, "ACTIVE", actor)).rejects.toThrow("cannot change from COMPLETED to ACTIVE");
  });

  it("rejects duplicate tournament codes and prevents deletion when teams or matches exist", async () => {
    const { actor, tournaments, service } = await setupStore();
    const created = await tournaments.createTournament(createInput(), actor);
    await expect(tournaments.createTournament(createInput({ tournamentName: "Another APL", seasonNumber: 4 }), actor)).rejects.toThrow("Tournament code is already in use");
    dependencies.getTournamentDependencyCounts.mockReturnValue({ teams: 1, matches: 0, unfinishedMatches: 0 });
    await expect(service.updateTournament(created.id, { tournamentCode: "APL-NEW" }, actor)).rejects.toThrow("Tournament identity cannot change");
    dependencies.getTournamentDependencyCounts.mockReturnValue({ teams: 0, matches: 1, unfinishedMatches: 0 });
    await expect(service.updateTournament(created.id, { matchFormat: "CUSTOM", customOvers: 20, totalOvers: 20 }, actor)).rejects.toThrow("Match format and overs cannot change");
    await expect(tournaments.deleteTournament(created.id, actor)).rejects.toThrow("This tournament has teams or matches");
  });

  it("searches, filters and paginates tournament records", async () => {
    const { actor, tournaments } = await setupStore();
    await tournaments.createTournament(createInput(), actor);
    await tournaments.createTournament(createInput({ tournamentName: "River Cup", tournamentCode: "RIVER-1", seasonNumber: 4 }), actor);
    const result = await tournaments.getAllTournaments({ search: "cup", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 1, sortBy: "startDate", sortOrder: "asc" });
    expect(result.tournaments).toHaveLength(1);
    expect(result.tournaments[0].tournamentName).toBe("River Cup");
    expect(result.pagination.totalTournaments).toBe(1);
    expect(result.seasons).toEqual([4, 3]);
  });

  it("validates chronological dates, custom overs and nonnegative points", () => {
    expect(() => createInput({ startDate: dateOffset(5), endDate: dateOffset(2) })).toThrow();
    expect(() => createInput({ matchFormat: "CUSTOM", customOvers: 10, totalOvers: 12 })).toThrow();
    expect(() => createInput({ pointsConfiguration: { winPoints: -1, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false } })).toThrow();
    expect(() => createInput({ tournamentLogo: "javascript:alert(1)" })).toThrow();
    expect(() => createInput({ tournamentLogo: "https://user:password@example.test/logo.png" })).toThrow();
  });
});
