import { baseApi } from "@/store/api/baseApi";
import type { Tournament, TournamentFilters, TournamentListResult, TournamentStatus } from "@/features/tournament-management/types/tournament.types";
import type { CreateTournamentInput, UpdateTournamentInput } from "@/features/tournament-management/validations/tournament.validation";

function buildTournamentQuery(filters: TournamentFilters) {
  const query = new URLSearchParams({
    search: filters.search,
    status: filters.status,
    season: String(filters.season),
    visibility: filters.visibility,
    page: String(filters.page),
    pageSize: String(filters.pageSize),
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  });
  return `tournaments?${query.toString()}`;
}

export const tournamentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTournaments: builder.query<TournamentListResult, TournamentFilters>({
      query: buildTournamentQuery,
      transformResponse: (response: { data: TournamentListResult }) => response.data,
      providesTags: (result) => [
        { type: "Tournaments", id: "LIST" },
        ...(result?.tournaments.map((tournament) => ({ type: "Tournaments" as const, id: tournament.id })) ?? []),
      ],
    }),
    getTournamentById: builder.query<Tournament, string>({
      query: (tournamentId) => `tournaments/${encodeURIComponent(tournamentId)}`,
      transformResponse: (response: { data: Tournament }) => response.data,
      providesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: tournamentId }],
    }),
    getPublicTournaments: builder.query<TournamentListResult, TournamentFilters>({
      query: (filters) => `public/${buildTournamentQuery(filters)}`,
      transformResponse: (response: { data: TournamentListResult }) => response.data,
      providesTags: [{ type: "Tournaments", id: "PUBLIC_LIST" }],
    }),
    getPublicTournamentById: builder.query<Tournament, string>({
      query: (tournamentId) => `public/tournaments/${encodeURIComponent(tournamentId)}`,
      transformResponse: (response: { data: Tournament }) => response.data,
      providesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    createTournament: builder.mutation<Tournament, CreateTournamentInput>({
      query: (body) => ({ url: "tournaments", method: "POST", body }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: "PUBLIC_LIST" }],
    }),
    updateTournament: builder.mutation<Tournament, { tournamentId: string; changes: UpdateTournamentInput }>({
      query: ({ tournamentId, changes }) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}`, method: "PUT", body: changes }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: (_result, _error, { tournamentId }) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    deleteTournament: builder.mutation<{ tournamentId: string }, string>({
      query: (tournamentId) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}`, method: "DELETE" }),
      transformResponse: (response: { data: { tournamentId: string } }) => response.data,
      invalidatesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    updateTournamentStatus: builder.mutation<Tournament, { tournamentId: string; tournamentStatus: TournamentStatus }>({
      query: ({ tournamentId, tournamentStatus }) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}/status`, method: "PATCH", body: { tournamentStatus } }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: (_result, _error, { tournamentId }) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    publishTournament: builder.mutation<Tournament, string>({
      query: (tournamentId) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}/publish`, method: "POST" }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    unpublishTournament: builder.mutation<Tournament, string>({
      query: (tournamentId) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}/unpublish`, method: "POST" }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
    archiveTournament: builder.mutation<Tournament, string>({
      query: (tournamentId) => ({ url: `tournaments/${encodeURIComponent(tournamentId)}/archive`, method: "POST" }),
      transformResponse: (response: { data: Tournament }) => response.data,
      invalidatesTags: (_result, _error, tournamentId) => [{ type: "Tournaments", id: "LIST" }, { type: "Tournaments", id: tournamentId }, { type: "Tournaments", id: "PUBLIC_LIST" }, { type: "Tournaments", id: `PUBLIC_${tournamentId}` }],
    }),
  }),
});

export const {
  useGetTournamentsQuery,
  useGetTournamentByIdQuery,
  useGetPublicTournamentsQuery,
  useGetPublicTournamentByIdQuery,
  useCreateTournamentMutation,
  useUpdateTournamentMutation,
  useDeleteTournamentMutation,
  useUpdateTournamentStatusMutation,
  usePublishTournamentMutation,
  useUnpublishTournamentMutation,
  useArchiveTournamentMutation,
} = tournamentApi;
