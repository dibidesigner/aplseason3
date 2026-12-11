"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { useGetTeamByIdQuery } from "@/features/team-management/services/teamApi";
import { apiErrorMessage, TeamStatusBadge } from "@/features/team-management/components/teamUi";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";

export function TeamDetails({ teamId }: { teamId: string }) {
  const [logoFailed, setLogoFailed] = useState(false); const { data: team, error, isLoading } = useGetTeamByIdQuery(teamId);
  const { currentUser } = useCurrentAdmin();
  const tournaments = useGetTournamentsQuery({ search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 100, sortBy: "startDate", sortOrder: "desc" });
  if (isLoading) return <LoadingSkeleton variant="block" />;
  if (error || !team) return <ErrorMessage>{apiErrorMessage(error)}</ErrorMessage>;
  const tournament = tournaments.data?.tournaments.find((item) => item.id === team.tournamentId);
  return <>
    <PageHeader title={team.teamName} eyebrow={`${team.shortName} · ${team.teamCode}`} description={tournament?.tournamentName ?? "Tournament details unavailable"} action={<div className="team-detail-actions"><Link className="ui-button ui-button--outline" href={`/admin/teams/${team.id}/squad`}>Manage squad</Link>{currentUser?.role === "SUPER_ADMIN" && <Link className="ui-button ui-button--primary" href={`/admin/teams/${team.id}/edit`}>Edit team</Link>}</div>} />
    <nav className="team-detail-tabs" aria-label="Team sections"><Link aria-current="page" href={`/admin/teams/${team.id}`}>Overview</Link><Link href={`/admin/teams/${team.id}/squad`}>Squad</Link><a href="#matches">Matches</a><a href="#statistics">Statistics</a></nav>
    <Card className="team-detail-card"><div className="team-detail-identity"><div className="team-detail-logo" style={{ backgroundColor: team.jerseyPrimaryColor }}>{team.teamLogo && !logoFailed ? <Image alt={`${team.teamName} logo`} fill sizes="110px" onError={() => setLogoFailed(true)} src={team.teamLogo} unoptimized /> : <span>{team.shortName}</span>}</div><div><TeamStatusBadge status={team.teamStatus} /><h2>{team.teamName}</h2><p>{team.teamDescription || "No team description has been added."}</p></div></div>
      <dl className="team-detail-grid"><Detail label="Tournament" value={tournament?.tournamentName ?? "Unavailable"} /><Detail label="Team code" value={team.teamCode} /><Detail label="Captain" value={team.teamCaptainId ? "Player directory unavailable" : "Not assigned"} /><Detail label="Vice-captain" value={team.teamViceCaptainId ? "Player directory unavailable" : "Not assigned"} /><Detail label="Home venue" value={team.homeVenue || "Not set"} /><Detail label="Registered" value={new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(team.createdAt))} /><Detail label="Jersey colors" value={`${team.jerseyPrimaryColor} · ${team.jerseySecondaryColor}`} /></dl>
    </Card>
    <Card className="team-module-unavailable" id="matches"><EmptyState title="Match history will appear here" description="Match Management has not been implemented yet, so no match records or statistics are available." /></Card>
  </>;
}
function Detail({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div>; }
