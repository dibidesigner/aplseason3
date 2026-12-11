"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Trophy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { TournamentCard } from "@/features/tournament-management/components/TournamentCard";
import { TournamentFilters } from "@/features/tournament-management/components/TournamentFilters";
import { TournamentStatistics } from "@/features/tournament-management/components/TournamentStatistics";
import type { TournamentFilters as TournamentFilterValues } from "@/features/tournament-management/types/tournament.types";

const DEFAULT_FILTERS: TournamentFilterValues = { search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 6, sortBy: "startDate", sortOrder: "desc" };

export function TournamentList() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { data, error, isLoading, isFetching, refetch } = useGetTournamentsQuery(filters);
  const { currentUser } = useCurrentAdmin();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";

  function updateFilters(changes: Partial<TournamentFilterValues>) {
    setFilters((previous) => ({ ...previous, ...changes, page: changes.page ?? ("search" in changes || "status" in changes || "season" in changes || "visibility" in changes || "pageSize" in changes ? 1 : previous.page) }));
  }

  return <>
    <PageHeader action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/tournaments/create"><Plus size={17} /> Create tournament</Link> : undefined} description="Manage cricket tournaments, seasons, fixtures and tournament configurations." eyebrow="COMPETITIONS" title="Tournament Management" />
    {data && <TournamentStatistics {...data.statistics} />}
    <Card className="tournament-list-panel"><TournamentFilters filters={filters} onChange={updateFilters} seasons={data?.seasons ?? []} />
      {error && <div className="tournament-list-error"><ErrorMessage>{getErrorMessage(error)}</ErrorMessage><Button onClick={() => void refetch()} size="small" variant="outline">Retry</Button></div>}
      {isLoading ? <div aria-busy="true" className="tournament-list-skeletons">{Array.from({ length: 3 }, (_, index) => <LoadingSkeleton className="tournament-card-skeleton" key={index} variant="block" />)}</div> : data?.tournaments.length ? <>
        <div aria-busy={isFetching} className="tournament-card-grid">{data.tournaments.map((tournament) => <TournamentCard currentUserRole={currentUser?.role ?? "ADMIN"} key={tournament.id} tournament={tournament} />)}</div>
        <div className="tournament-pagination"><span>{data.pagination.totalTournaments} tournament{data.pagination.totalTournaments === 1 ? "" : "s"}</span><div><Button disabled={filters.page <= 1 || isFetching} onClick={() => updateFilters({ page: filters.page - 1 })} size="small" variant="outline"><ArrowLeft size={15} /> Previous</Button><span>Page {data.pagination.page} of {data.pagination.totalPages}</span><Button disabled={filters.page >= data.pagination.totalPages || isFetching} onClick={() => updateFilters({ page: filters.page + 1 })} size="small" variant="outline">Next <ArrowRight size={15} /></Button></div></div>
      </> : error ? null : <EmptyState action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/tournaments/create">Create APL Season 3</Link> : undefined} description="Create a tournament or change the selected filters." icon={<Trophy size={24} />} title="No tournaments found" />}
    </Card>
  </>;
}

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "data" in error) {
    const response = error.data;
    if (typeof response === "object" && response !== null && "error" in response && typeof response.error === "object" && response.error !== null && "message" in response.error) return String(response.error.message);
  }
  return "Could not load tournaments. Check your connection and try again.";
}
