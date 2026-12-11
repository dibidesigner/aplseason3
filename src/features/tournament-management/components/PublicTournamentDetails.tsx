"use client";

import Link from "next/link";
import Image from "next/image";
import { Card, ErrorMessage, LoadingSpinner, PageHeader } from "@/components/ui/Display";
import { useGetPublicTournamentByIdQuery } from "@/features/tournament-management/services/tournamentApi";
import { TournamentStatusBadge } from "@/features/tournament-management/components/TournamentStatusBadge";

export function PublicTournamentDetails({ tournamentId }: { tournamentId: string }) {
  const { data: tournament, error, isLoading } = useGetPublicTournamentByIdQuery(tournamentId);
  if (isLoading) return <LoadingSpinner label="Loading public tournament details" />;
  if (error || !tournament) return <><ErrorMessage>This public tournament could not be found.</ErrorMessage><Link href="/tournaments">Browse tournaments</Link></>;
  return <section className="public-tournament-details">
    <Link href="/tournaments">← All tournaments</Link>
    <div className="public-tournament-details__status"><TournamentStatusBadge status={tournament.tournamentStatus} /><span>Season {tournament.seasonNumber} · {tournament.tournamentCode}</span></div>
    {tournament.tournamentLogo && <div className="tournament-detail-logo"><Image alt={`${tournament.tournamentName} logo`} fill sizes="96px" src={tournament.tournamentLogo} unoptimized /></div>}
    <PageHeader description={tournament.description || "Official tournament information."} eyebrow="TOURNAMENT" title={tournament.tournamentName} />
    <div className="public-tournament-info-grid">
      <Card><span>Dates</span><strong>{formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}</strong></Card>
      <Card><span>Venue</span><strong>{[tournament.venue, tournament.city, tournament.state, tournament.country].join(", ")}</strong></Card>
      <Card><span>Format</span><strong>{tournament.matchFormat} · {tournament.totalOvers} overs</strong></Card>
      <Card><span>Planned teams</span><strong>{tournament.totalTeams}</strong></Card>
    </div>
  </section>;
}

function formatDate(date: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }
