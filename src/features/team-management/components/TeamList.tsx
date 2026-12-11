"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Search, Shield, Users, CheckCircle2, CircleSlash } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { Input, Select } from "@/components/ui/forms/FormFields";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { AdminTeamCard } from "@/features/team-management/components/AdminTeamCard";
import { useGetTeamsQuery } from "@/features/team-management/services/teamApi";
import type { TeamListFilters } from "@/features/team-management/types/team.types";
import { apiErrorMessage, Statistic } from "@/features/team-management/components/teamUi";

const DEFAULT_FILTERS: TeamListFilters = { search: "", tournamentId: "", status: "ALL", page: 1, pageSize: 9, sortBy: "teamName", sortOrder: "asc" };
export function TeamList() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { data, error, isLoading, isFetching, refetch } = useGetTeamsQuery(filters);
  const tournaments = useGetTournamentsQuery({ search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 100, sortBy: "startDate", sortOrder: "desc" });
  const { currentUser } = useCurrentAdmin();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  function change(changes: Partial<TeamListFilters>) { setFilters((previous) => ({ ...previous, ...changes, page: changes.page ?? ("search" in changes || "tournamentId" in changes || "status" in changes || "sortBy" in changes || "sortOrder" in changes ? 1 : previous.page) })); }
  return <>
    <PageHeader title="Team Management" eyebrow="COMPETITIONS" description="Manage tournament teams, team information, player squads and leadership." action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/teams/create"><Plus size={17} /> Add New Team</Link> : undefined} />
    {data && <div className="team-stat-grid">
      <Statistic label="Total Teams" value={data.statistics.totalTeams} icon={<Shield size={19} />} />
      <Statistic label="Active Teams" value={data.statistics.activeTeams} icon={<CheckCircle2 size={19} />} />
      <Statistic label="Inactive Teams" value={data.statistics.inactiveTeams} icon={<CircleSlash size={19} />} />
      <Statistic label="Registered Players" value={data.statistics.totalPlayers} icon={<Users size={19} />} />
    </div>}
    <Card className="team-list-panel">
      <div className="team-filters">
        <label className="team-search"><span className="sr-only">Search teams</span><Search size={17} /><Input onChange={(event) => change({ search: event.target.value })} placeholder="Search name, code or tournament" value={filters.search} /></label>
        <Select aria-label="Filter by tournament" onChange={(event) => change({ tournamentId: event.target.value })} value={filters.tournamentId}><option value="">All tournaments</option>{tournaments.data?.tournaments.map((item) => <option key={item.id} value={item.id}>{item.tournamentName}</option>)}</Select>
        <Select aria-label="Filter by team status" onChange={(event) => change({ status: event.target.value as TeamListFilters["status"] })} value={filters.status}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select>
        <Select aria-label="Sort teams" onChange={(event) => change({ sortBy: event.target.value as TeamListFilters["sortBy"] })} value={filters.sortBy}><option value="teamName">Team name</option><option value="createdAt">Date added</option><option value="teamStatus">Status</option></Select>
        <Select aria-label="Sort direction" onChange={(event) => change({ sortOrder: event.target.value as TeamListFilters["sortOrder"] })} value={filters.sortOrder}><option value="asc">Ascending</option><option value="desc">Descending</option></Select>
      </div>
      {error && <div className="team-list-error"><ErrorMessage>{apiErrorMessage(error)}</ErrorMessage><Button onClick={() => void refetch()} size="small" variant="outline">Retry</Button></div>}
      {isLoading ? <div className="team-card-grid" aria-busy="true">{Array.from({ length: 3 }, (_, index) => <LoadingSkeleton key={index} variant="block" className="team-card-skeleton" />)}</div> : data?.teams.length ? <div className="team-card-grid" aria-busy={isFetching}>{data.teams.map((team) => <AdminTeamCard currentUserRole={currentUser?.role ?? "ADMIN"} key={team.id} team={team} />)}</div> : !error && <EmptyState icon={<Shield size={24} />} title="No teams found" description="Create a team or adjust your search and filters." action={isSuperAdmin ? <Link className="ui-button ui-button--primary" href="/admin/teams/create">Add New Team</Link> : undefined} />}
      {!!data?.teams.length && <div className="team-pagination"><span>{data.pagination.totalTeams} teams</span><div><Button disabled={filters.page <= 1 || isFetching} onClick={() => change({ page: filters.page - 1 })} size="small" variant="outline">Previous</Button><span>Page {data.pagination.page} of {data.pagination.totalPages}</span><Button disabled={filters.page >= data.pagination.totalPages || isFetching} onClick={() => change({ page: filters.page + 1 })} size="small" variant="outline">Next</Button></div></div>}
    </Card>
  </>;
}
