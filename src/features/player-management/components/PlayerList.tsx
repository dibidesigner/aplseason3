"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Search, UserRound, Users, Activity, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { Input, Select } from "@/components/ui/forms/FormFields";
import { useGetPlayersQuery } from "@/features/player-management/services/playerApi";
import { PlayerCard } from "@/features/player-management/components/PlayerCard";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { useGetTeamsQuery } from "@/features/team-management/services/teamApi";
import type { PlayerListFilters } from "@/features/player-management/types/player.types";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

const DEFAULT_FILTERS: PlayerListFilters = { search: "", role: "ALL", status: "ALL", tournamentId: "", teamId: "", page: 1, pageSize: 9, sortBy: "fullName", sortOrder: "asc" };
export function PlayerList() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const players = useGetPlayersQuery(filters);
  const tournaments = useGetTournamentsQuery({ search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 100, sortBy: "startDate", sortOrder: "desc" });
  const teams = useGetTeamsQuery({ search: "", tournamentId: filters.tournamentId, status: "ALL", page: 1, pageSize: 100, sortBy: "teamName", sortOrder: "asc" });
  const { currentUser } = useCurrentAdmin(); const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  function update(changes: Partial<PlayerListFilters>) { setFilters((current) => ({ ...current, ...changes, ...(changes.tournamentId !== undefined && !("teamId" in changes) ? { teamId: "" } : {}), page: changes.page ?? ("search" in changes || "role" in changes || "status" in changes || "tournamentId" in changes || "teamId" in changes || "sortBy" in changes || "sortOrder" in changes ? 1 : current.page) })); }
  return <>
    <PageHeader title="Player Management" eyebrow="SQUADS" description="Manage player profiles, cricketing skills, team registrations and player records." action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/players/create"><Plus size={17} /> Add New Player</Link> : undefined} />
    {players.data && <div className="player-stat-grid"><Statistic label="Total Players" value={players.data.statistics.totalPlayers} icon={<Users size={19} />} /><Statistic label="Active Players" value={players.data.statistics.activePlayers} icon={<Activity size={19} />} /><Statistic label="Inactive Players" value={players.data.statistics.inactivePlayers} icon={<UserRound size={19} />} /><Statistic label="All-Rounders" value={players.data.statistics.allRounders} icon={<ShieldCheck size={19} />} /></div>}
    <Card className="player-list-panel"><div className="player-filters">
      <label className="player-search"><span className="sr-only">Search players</span><Search size={17} /><Input onChange={(event) => update({ search: event.target.value })} placeholder="Search player name or code" value={filters.search} /></label>
      <Select aria-label="Filter by player role" onChange={(event) => update({ role: event.target.value as PlayerListFilters["role"] })} value={filters.role}><option value="ALL">All roles</option><option value="BATSMAN">Batsman</option><option value="BOWLER">Bowler</option><option value="ALL_ROUNDER">All-rounder</option><option value="WICKET_KEEPER">Wicket keeper</option></Select>
      <Select aria-label="Filter by status" onChange={(event) => update({ status: event.target.value as PlayerListFilters["status"] })} value={filters.status}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select>
      <Select aria-label="Filter by tournament" onChange={(event) => update({ tournamentId: event.target.value })} value={filters.tournamentId}><option value="">All tournaments</option>{tournaments.data?.tournaments.map((tournament) => <option key={tournament.id} value={tournament.id}>{tournament.tournamentName}</option>)}</Select>
      <Select aria-label="Filter by team" onChange={(event) => update({ teamId: event.target.value })} value={filters.teamId}><option value="">All teams</option>{teams.data?.teams.map((team) => <option key={team.id} value={team.id}>{team.teamName}</option>)}</Select>
      <Select aria-label="Sort players by" onChange={(event) => update({ sortBy: event.target.value as PlayerListFilters["sortBy"] })} value={filters.sortBy}><option value="fullName">Name</option><option value="playerCode">Player code</option><option value="playerRole">Role</option><option value="createdAt">Date added</option></Select>
      <Select aria-label="Sort order" onChange={(event) => update({ sortOrder: event.target.value as PlayerListFilters["sortOrder"] })} value={filters.sortOrder}><option value="asc">Ascending</option><option value="desc">Descending</option></Select>
    </div>
      {players.error && <div className="player-list-error"><ErrorMessage>{apiErrorMessage(players.error)}</ErrorMessage><Button onClick={() => void players.refetch()} size="small" variant="outline">Retry</Button></div>}
      {players.isLoading ? <div className="player-card-grid" aria-busy="true">{Array.from({ length: 3 }, (_, index) => <LoadingSkeleton className="player-card-skeleton" key={index} variant="block" />)}</div> : players.data?.players.length ? <div className="player-card-grid" aria-busy={players.isFetching}>{players.data.players.map((player) => <PlayerCard currentUserRole={currentUser?.role ?? "ADMIN"} key={player.id} player={player} />)}</div> : !players.error && <EmptyState title="No players found" description="Add a player or adjust the search and filters." icon={<UserRound size={24} />} action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/players/create">Add New Player</Link> : undefined} />}
      {!!players.data?.players.length && <div className="player-pagination"><span>{players.data.pagination.totalPlayers} players</span><div><Button disabled={filters.page <= 1 || players.isFetching} onClick={() => update({ page: filters.page - 1 })} size="small" variant="outline"><ArrowLeft size={15} /> Previous</Button><span>Page {players.data.pagination.page} of {players.data.pagination.totalPages}</span><Button disabled={filters.page >= players.data.pagination.totalPages || players.isFetching} onClick={() => update({ page: filters.page + 1 })} size="small" variant="outline">Next <ArrowRight size={15} /></Button></div></div>}
    </Card>
  </>;
}
function Statistic({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) { return <Card className="player-stat-card"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></Card>; }
