"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Card, ErrorMessage, LoadingSkeleton, PageHeader, StatusBadge } from "@/components/ui/Display";
import { useGetPlayerByIdQuery, useGetPlayerStatisticsQuery } from "@/features/player-management/services/playerApi";
import { PlayerMemberships } from "@/features/player-management/components/PlayerMemberships";
import { PlayerStatistics } from "@/features/player-management/components/PlayerStatistics";
import { formatRole, formatStyle } from "@/features/player-management/components/PlayerCard";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

export function PlayerDetails({ playerId, showMembershipsOnly = false }: { playerId: string; showMembershipsOnly?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false); const player = useGetPlayerByIdQuery(playerId); const statistics = useGetPlayerStatisticsQuery({ playerId }); const { currentUser } = useCurrentAdmin();
  if (player.isLoading) return <LoadingSkeleton variant="block" />;
  if (player.error || !player.data) return <ErrorMessage>{apiErrorMessage(player.error)}</ErrorMessage>;
  const data = player.data; const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  if (showMembershipsOnly) return <><PageHeader title={`${data.displayName} · Teams`} eyebrow={data.playerCode} description="Manage tournament registrations and membership history." action={<Link className="ui-button ui-button--outline" href={`/admin/players/${playerId}`}>Player profile</Link>} /><PlayerMemberships playerId={playerId} /></>;
  return <>
    <PageHeader title={data.displayName} eyebrow={`PLAYER PROFILE · ${data.playerCode}`} description={data.fullName} action={<div className="player-detail-actions"><Link className="ui-button ui-button--outline" href={`/admin/players/${playerId}/teams`}>Manage teams</Link>{isSuperAdmin && <Link className="ui-button ui-button--primary" href={`/admin/players/${playerId}/edit`}>Edit player</Link>}</div>} />
    <nav className="player-detail-tabs" aria-label="Player profile sections"><a aria-current="page" href="#overview">Overview</a><Link href={`/admin/players/${playerId}/teams`}>Team memberships</Link><a href="#statistics">Statistics</a></nav>
    <Card className="player-profile-card" id="overview"><div className="player-profile-header"><div className="player-profile-photo">{data.profileImage && !imageFailed ? <Image alt={`${data.fullName} profile photograph`} fill sizes="128px" onError={() => setImageFailed(true)} src={data.profileImage} unoptimized /> : <span>{data.displayName.slice(0, 1).toUpperCase()}</span>}</div><div className="player-profile-copy"><div className="player-profile-badges"><StatusBadge label={data.playerStatus === "ACTIVE" ? "Active" : "Inactive"} status={data.playerStatus === "ACTIVE" ? "active" : "neutral"} /><span className="player-role-badge">{formatRole(data.playerRole)}</span></div><h2>{data.fullName}</h2><p>{data.displayName} · {data.playerCode}</p></div></div>
      <dl className="player-detail-grid"><Detail label="Date of birth" value={data.dateOfBirth ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${data.dateOfBirth}T00:00:00Z`)) : "Not provided"} /><Detail label="City" value={data.city || "Not provided"} /><Detail label="Batting style" value={formatStyle(data.battingStyle)} /><Detail label="Bowling style" value={formatStyle(data.bowlingStyle)} /><Detail label="Mobile (admin only)" value={data.mobileNumber ?? "Not provided"} /><Detail label="Email (admin only)" value={data.email ?? "Not provided"} /><Detail label="Playing skills" value={data.playingSkills.length ? data.playingSkills.map(formatRole).join(", ") : "Not provided"} /><Detail label="Biography" value={data.biography || "No biography added."} /></dl>
    </Card>
    <section className="player-profile-section" id="memberships"><div className="player-profile-section__heading"><div><p className="section-eyebrow">TOURNAMENT HISTORY</p><h2>Team memberships</h2></div><Link href={`/admin/players/${playerId}/teams`}>Manage all</Link></div><PlayerMemberships playerId={playerId} /></section>
    <section className="player-profile-section" id="statistics"><div className="player-profile-section__heading"><div><p className="section-eyebrow">CAREER RECORD</p><h2>Player statistics</h2></div></div>{statistics.error && <ErrorMessage>{apiErrorMessage(statistics.error)}</ErrorMessage>}<PlayerStatistics statistics={statistics.data} /></section>
  </>;
}
function Detail({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div>; }
