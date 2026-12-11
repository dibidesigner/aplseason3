import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTournamentSchema } from "@/features/tournament-management/validations/tournament.validation";
import { createTeamSchema } from "@/features/team-management/validations/team.validation";

const dependencyAdapter = vi.hoisted(() => ({ getTeamDependencyCounts: vi.fn(() => ({ matches: 0 })) }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/repositories/teamDependencyRepository", () => dependencyAdapter);

let temporaryDirectory: string;
function dateOffset(offset: number) { const date = new Date(); date.setUTCDate(date.getUTCDate() + offset); return date.toISOString().slice(0, 10); }
function tournamentInput(code = "APL-S3") {
  const today = dateOffset(0);
  return createTournamentSchema.parse({ tournamentName: `Tournament ${code}`, tournamentCode: code, seasonNumber: code === "APL-S3" ? 3 : 4, tournamentLogo: null, description: "Test season", startDate: dateOffset(4), endDate: dateOffset(8), registrationStartDate: today, registrationEndDate: dateOffset(2), venue: "APL Ground", city: "Kolkata", state: "WB", country: "India", totalTeams: 4, totalOvers: 20, matchFormat: "T20", customOvers: null, maximumPlayingXI: 11, maximumSubstitutePlayers: 4, tournamentStatus: "DRAFT", visibility: "PRIVATE", pointsConfiguration: { winPoints: 2, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false } });
}
function teamInput(tournamentId: string, overrides: Record<string, unknown> = {}) {
  return createTeamSchema.parse({ tournamentId, teamName: "Riverside Royals", shortName: "Royals", teamCode: "RR", teamLogo: null, teamDescription: "", teamCaptainId: null, teamViceCaptainId: null, homeVenue: "", jerseyPrimaryColor: "#10243A", jerseySecondaryColor: "#1976D2", teamStatus: "ACTIVE", ...overrides });
}

describe("development team repository", () => {
  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-teams-"));
    vi.stubEnv("NODE_ENV", "test"); vi.stubEnv("APL_USER_MANAGEMENT_DATA_FILE", join(temporaryDirectory, "store.json"));
    vi.stubEnv("INITIAL_SUPER_ADMIN_FULL_NAME", "Team Test Admin"); vi.stubEnv("INITIAL_SUPER_ADMIN_USERNAME", "team-root"); vi.stubEnv("INITIAL_SUPER_ADMIN_EMAIL", "team-root@example.test");
    vi.stubEnv("INITIAL_SUPER_ADMIN_MOBILE_NUMBER", "+14155550100"); vi.stubEnv("INITIAL_SUPER_ADMIN_PASSWORD", "TeamTestBootstrap1!");
    dependencyAdapter.getTeamDependencyCounts.mockReturnValue({ matches: 0 }); vi.resetModules();
  });
  afterEach(async () => { vi.unstubAllEnvs(); await rm(temporaryDirectory, { recursive: true, force: true }); });

  async function setup() {
    const users = await import("./userRepository"); const [actor] = (await users.getAllUsers({ search: "", role: "ALL", status: "ALL", page: 1, pageSize: 10, sortBy: "fullName", sortOrder: "asc" })).users;
    const tournaments = await import("./tournamentRepository"); const first = await tournaments.createTournament(tournamentInput(), actor); const second = await tournaments.createTournament(tournamentInput("APL-S4"), actor);
    return { actor, first, second, repository: await import("./teamRepository"), store: await import("./developmentUserStore") };
  }

  it("creates, lists, updates, changes status and soft-deletes a team", async () => {
    const { actor, first, repository } = await setup();
    const team = await repository.createTeam(teamInput(first.id), actor);
    expect(await repository.getTeamById(team.id)).toMatchObject({ id: team.id, tournamentId: first.id });
    const list = await repository.getAllTeams({ search: "royal", tournamentId: first.id, status: "ALL", page: 1, pageSize: 10, sortBy: "teamName", sortOrder: "asc" });
    expect(list.teams[0]).toMatchObject({ teamName: "Riverside Royals", tournamentName: "Tournament APL-S3", playerCount: 0 });
    expect(await repository.updateTeam(team.id, { teamDescription: "Updated" }, actor)).toMatchObject({ teamDescription: "Updated" });
    expect(await repository.changeTeamStatus(team.id, "INACTIVE", actor)).toMatchObject({ teamStatus: "INACTIVE" });
    const tournamentRepository = await import("./tournamentRepository");
    await expect(tournamentRepository.deleteTournament(first.id, actor)).rejects.toThrow("has teams or matches");
    await repository.deleteTeam(team.id, actor);
    expect(await repository.getTeamById(team.id)).toBeNull();
  });

  it("scopes duplicate team names and codes to a tournament", async () => {
    const { actor, first, second, repository } = await setup();
    await repository.createTeam(teamInput(first.id), actor);
    await expect(repository.createTeam(teamInput(first.id), actor)).rejects.toThrow("name already exists");
    await expect(repository.createTeam(teamInput(first.id, { teamName: "Another Club" }), actor)).rejects.toThrow("code already exists");
    expect(await repository.createTeam(teamInput(second.id), actor)).toMatchObject({ tournamentId: second.id });
  });

  it("blocks deletion when a team has membership history or match dependencies", async () => {
    const { actor, first, repository, store } = await setup(); const team = await repository.createTeam(teamInput(first.id), actor);
    await store.updateDevelopmentUserStore((data) => { data.teamMemberships.push({ id: crypto.randomUUID(), tournamentId: first.id, teamId: team.id, playerId: crypto.randomUUID(), jerseyNumber: 7, playingRole: "BATTER", membershipStatus: "RELEASED", availability: "AVAILABLE", joinedAt: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); });
    await expect(repository.deleteTeam(team.id, actor)).rejects.toThrow("registered players or match history");
    const other = await repository.createTeam(teamInput(first.id, { teamName: "Harbor XI", teamCode: "HXI" }), actor);
    dependencyAdapter.getTeamDependencyCounts.mockReturnValue({ matches: 2 });
    await expect(repository.deleteTeam(other.id, actor)).rejects.toMatchObject({ matchCount: 2 });
  });

  it("requires distinct active squad members for captain and vice-captain", async () => {
    const { actor, first, repository, store } = await setup(); const team = await repository.createTeam(teamInput(first.id), actor);
    const captainId = crypto.randomUUID(); const viceCaptainId = crypto.randomUUID(); const now = new Date().toISOString();
    await store.updateDevelopmentUserStore((data) => {
      for (const [index, playerId] of [captainId, viceCaptainId].entries()) data.players.push({ id: playerId, playerCode: `LEADER-${index}`, fullName: `Leader ${index}`, displayName: `Leader ${index}`, profileImage: null, dateOfBirth: null, mobileNumber: null, email: null, city: "Kolkata", playerRole: "BATSMAN", battingStyle: "RIGHT_HANDED", bowlingStyle: "NONE", playingSkills: ["BATTING"], biography: "", playerStatus: "ACTIVE", createdAt: now, updatedAt: now, deletedAt: null });
      for (const playerId of [captainId, viceCaptainId]) data.teamMemberships.push({ id: crypto.randomUUID(), tournamentId: first.id, teamId: team.id, playerId, jerseyNumber: data.teamMemberships.length + 1, playingRole: "BATTER", membershipStatus: "ACTIVE", availability: "AVAILABLE", joinedAt: now, createdAt: now, updatedAt: now });
    });
    const membershipRepository = await import("./teamMembershipRepository");
    await expect(membershipRepository.setTeamLeadership(team.id, captainId, captainId, actor)).rejects.toThrow("must be different players");
    await expect(membershipRepository.setTeamLeadership(team.id, crypto.randomUUID(), viceCaptainId, actor)).rejects.toThrow("active squad");
    expect(await membershipRepository.setTeamLeadership(team.id, captainId, viceCaptainId, actor)).toMatchObject({ teamCaptainId: captainId, teamViceCaptainId: viceCaptainId });
  });

  it("publishes only active teams in public tournaments", async () => {
    const { actor, first, repository } = await setup(); const team = await repository.createTeam(teamInput(first.id), actor);
    expect(await repository.getPublicTeams()).toEqual([]);
    const tournaments = await import("./tournamentRepository"); await tournaments.publishTournament(first.id, actor);
    expect(await repository.getPublicTeamById(team.id)).toMatchObject({ id: team.id, teamName: "Riverside Royals", tournamentName: "Tournament APL-S3" });
    await repository.changeTeamStatus(team.id, "INACTIVE", actor); expect(await repository.getPublicTeamById(team.id)).toBeNull();
  });
});
