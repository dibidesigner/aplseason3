"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorMessage, LoadingSpinner, PageHeader } from "@/components/ui/Display";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { useGetTournamentByIdQuery } from "@/features/tournament-management/services/tournamentApi";
import { TournamentStatusBadge, TournamentVisibilityBadge } from "@/features/tournament-management/components/TournamentStatusBadge";

const TOURNAMENT_TABS = ["Overview", "Teams", "Matches", "Statistics", "Settings"] as const;
type TournamentTab = typeof TOURNAMENT_TABS[number];

export function TournamentDetails({ tournamentId }: { tournamentId: string }) {
  const [activeTab, setActiveTab] = useState<TournamentTab>("Overview");
  const { currentUser } = useCurrentAdmin();
  const { data: tournament, error, isLoading } = useGetTournamentByIdQuery(tournamentId);

  if (isLoading) return <LoadingSpinner label="Loading tournament details" />;
  if (error || !tournament) return <><ErrorMessage>{getErrorMessage(error)}</ErrorMessage><Link href="/admin/tournaments">Back to tournaments</Link></>;

  const canEdit = currentUser?.role === "SUPER_ADMIN";
  const location = [tournament.venue, tournament.city, tournament.state, tournament.country].join(", ");

  return <>
    <PageHeader
      action={<div className="tournament-detail-header-actions"><Link className="ui-button ui-button--outline" href="/admin/tournaments"><ArrowLeft size={16} /> Tournaments</Link>{canEdit && !tournament.archivedAt && <Link className="ui-button ui-button--primary" href={`/admin/tournaments/${tournament.id}/edit`}><Pencil size={16} /> Edit details</Link>}</div>}
      description={`${tournament.tournamentCode} · Season ${tournament.seasonNumber}`}
      eyebrow="TOURNAMENT OVERVIEW"
      title={tournament.tournamentName}
    />
    <div className="tournament-detail-badges"><TournamentStatusBadge status={tournament.tournamentStatus} /><TournamentVisibilityBadge visibility={tournament.visibility} />{tournament.archivedAt && <span className="tournament-archived-label">Archived</span>}</div>
    <Card className="tournament-tabs-card"><div aria-label="Tournament sections" className="tournament-tabs" role="tablist">
      {TOURNAMENT_TABS.map((tab) => <Button aria-selected={activeTab === tab} className="tournament-tab" key={tab} onClick={() => setActiveTab(tab)} role="tab" variant={activeTab === tab ? "primary" : "ghost"}>{tab}</Button>)}
    </div>
      {activeTab === "Overview" && <div className="tournament-detail-content">
        {tournament.tournamentLogo && <div className="tournament-detail-logo"><Image alt={`${tournament.tournamentName} logo`} fill sizes="96px" src={tournament.tournamentLogo} unoptimized /></div>}
        <section className="tournament-detail-stats" aria-label="Tournament activity statistics">
          <Metric label="Registered teams" /><Metric label="Total players" /><Metric label="Total matches" /><Metric label="Live matches" /><Metric label="Completed matches" /><Metric label="Upcoming matches" />
        </section>
        <section className="tournament-detail-section"><h2>About this tournament</h2><p>{tournament.description || "No tournament description has been added."}</p></section>
        <section className="tournament-detail-section"><h2>Schedule and venue</h2><dl className="tournament-detail-grid"><Detail label="Tournament dates" value={`${formatDate(tournament.startDate)} – ${formatDate(tournament.endDate)}`} /><Detail label="Registration period" value={`${formatDate(tournament.registrationStartDate)} – ${formatDate(tournament.registrationEndDate)}`} /><Detail label="Location" value={location} /></dl></section>
        <section className="tournament-detail-section"><h2>Match configuration</h2><dl className="tournament-detail-grid"><Detail label="Format" value={tournament.matchFormat === "CUSTOM" ? `Custom · ${tournament.totalOvers} overs` : `${tournament.matchFormat} · ${tournament.totalOvers} overs`} /><Detail label="Planned teams" value={String(tournament.totalTeams)} /><Detail label="Playing XI size" value={String(tournament.maximumPlayingXI)} /><Detail label="Maximum substitutes" value={String(tournament.maximumSubstitutePlayers)} /></dl></section>
      </div>}
      {activeTab === "Teams" && <EmptyState description="Team registration will appear here when the team-management module is available." title="Teams are not available yet" />}
      {activeTab === "Matches" && <EmptyState description="Fixtures and match records will appear here when match management is available." title="Matches are not available yet" />}
      {activeTab === "Statistics" && <EmptyState description="Tournament statistics will appear here when match results are connected." title="Statistics are not available yet" />}
      {activeTab === "Settings" && <section className="tournament-detail-content tournament-detail-section"><h2>Points configuration</h2><dl className="tournament-detail-grid"><Detail label="Win" value={`${tournament.pointsConfiguration.winPoints} points`} /><Detail label="Tie" value={`${tournament.pointsConfiguration.tiePoints} points`} /><Detail label="No result" value={`${tournament.pointsConfiguration.noResultPoints} points`} /><Detail label="Loss" value={`${tournament.pointsConfiguration.lossPoints} points`} /><Detail label="Net run rate" value={tournament.pointsConfiguration.nrrEnabled ? "Enabled" : "Disabled"} /><Detail label="Super Over" value={tournament.pointsConfiguration.superOverEnabled ? "Enabled" : "Disabled"} /><Detail label="Created" value={formatTimestamp(tournament.createdAt)} /><Detail label="Last updated" value={formatTimestamp(tournament.updatedAt)} /></dl></section>}
    </Card>
  </>;
}

function Metric({ label }: { label: string }) { return <Card className="tournament-detail-metric"><span>{label}</span><strong>Not available</strong><small>Related module not connected</small></Card>; }
function Detail({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div>; }
function formatDate(date: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }
function formatTimestamp(date: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date)); }
function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "data" in error) {
    const response = error.data;
    if (typeof response === "object" && response !== null && "error" in response && typeof response.error === "object" && response.error !== null && "message" in response.error) return String(response.error.message);
  }
  return "Tournament details could not be loaded.";
}
