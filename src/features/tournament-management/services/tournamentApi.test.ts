import { afterEach, describe, expect, it, vi } from "vitest";
import { makeStore } from "@/store/store";
import { tournamentApi } from "@/features/tournament-management/services/tournamentApi";
import type { Tournament, TournamentListResult } from "@/features/tournament-management/types/tournament.types";

const tournament: Tournament = {
  id: "tournament-123",
  tournamentName: "APL Season 3",
  tournamentCode: "APL-S3",
  seasonNumber: 3,
  tournamentLogo: null,
  description: "Test tournament",
  startDate: "2030-01-01",
  endDate: "2030-01-04",
  registrationStartDate: "2029-12-01",
  registrationEndDate: "2029-12-20",
  venue: "APL Ground",
  city: "Kolkata",
  state: "West Bengal",
  country: "India",
  totalTeams: 4,
  totalOvers: 20,
  matchFormat: "T20",
  customOvers: null,
  maximumPlayingXI: 11,
  maximumSubstitutePlayers: 4,
  tournamentStatus: "UPCOMING",
  visibility: "PUBLIC",
  pointsConfiguration: { winPoints: 2, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false },
  createdBy: "admin-123",
  createdAt: "2029-10-01T00:00:00.000Z",
  updatedAt: "2029-10-01T00:00:00.000Z",
  archivedAt: null,
};

const listResult: TournamentListResult = {
  tournaments: [tournament],
  pagination: { page: 1, pageSize: 10, totalTournaments: 1, totalPages: 1 },
  statistics: { totalTournaments: 1, activeTournaments: 0, upcomingTournaments: 1, completedTournaments: 0 },
  seasons: [3],
};

describe("tournament RTK Query", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("refetches the subscribed tournament list after a mutation invalidates its cache tag", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn(async (request: RequestInfo | URL) => {
      const url = request instanceof Request ? request.url : String(request);
      requestUrls.push(url);
      const data = url.includes("/status") ? tournament : listResult;
      return new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "Content-Type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);

    const store = makeStore();
    const filters = { search: "", status: "ALL" as const, season: "ALL" as const, visibility: "ALL" as const, page: 1, pageSize: 10, sortBy: "startDate" as const, sortOrder: "desc" as const };
    const subscription = store.dispatch(tournamentApi.endpoints.getTournaments.initiate(filters));
    await subscription.unwrap();
    await store.dispatch(tournamentApi.endpoints.updateTournamentStatus.initiate({ tournamentId: tournament.id, tournamentStatus: "ACTIVE" })).unwrap();

    await vi.waitFor(() => expect(requestUrls.filter((url) => url.includes("tournaments?")).length).toBeGreaterThanOrEqual(2));
    subscription.unsubscribe();
    store.dispatch(tournamentApi.util.resetApiState());
  });
});
