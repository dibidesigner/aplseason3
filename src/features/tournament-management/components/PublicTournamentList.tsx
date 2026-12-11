"use client";

import Link from "next/link";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { useGetPublicTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { TournamentStatusBadge } from "@/features/tournament-management/components/TournamentStatusBadge";
import type { TournamentFilters } from "@/features/tournament-management/types/tournament.types";

const PUBLIC_FILTERS: TournamentFilters = { search: "", status: "ALL", season: "ALL", visibility: "PUBLIC", page: 1, pageSize: 12, sortBy: "startDate", sortOrder: "desc" };

export function PublicTournamentList() {
  const { data, error, isLoading } = useGetPublicTournamentsQuery(PUBLIC_FILTERS);
  return <section className="public-tournaments">
    <PageHeader description="Official tournament schedules and season information." eyebrow="COMPETITIONS" title="Tournaments" />
    {isLoading && <div className="tournament-list-skeletons"><LoadingSkeleton variant="block" /><LoadingSkeleton variant="block" /></div>}
    {error && <ErrorMessage>Public tournament information is temporarily unavailable.</ErrorMessage>}
    {data?.tournaments.length ? <div className="public-tournament-grid">{data.tournaments.map((tournament) => <Card className="public-tournament-card" key={tournament.id}>
      <div className="public-tournament-card__eyebrow">Season {tournament.seasonNumber} · {tournament.tournamentCode}</div>
      <TournamentStatusBadge status={tournament.tournamentStatus} />
      <h2><Link href={`/tournaments/${tournament.id}`}>{tournament.tournamentName}</Link></h2>
      <p>{tournament.description || `${tournament.matchFormat} cricket tournament hosted in ${tournament.city}.`}</p>
      <span>{formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}</span>
      <Link className="ui-button ui-button--outline ui-button--small" href={`/tournaments/${tournament.id}`}>Tournament details</Link>
    </Card>)}</div> : !isLoading && !error ? <EmptyState description="There are no public tournaments available right now." title="No published tournaments" /> : null}
  </section>;
}

function formatDate(date: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }
