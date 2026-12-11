"use client";

import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/forms/FormFields";
import type { TournamentFilters as TournamentFilterValues } from "@/features/tournament-management/types/tournament.types";

export function TournamentFilters({ filters, seasons, onChange }: { filters: TournamentFilterValues; seasons: number[]; onChange: (changes: Partial<TournamentFilterValues>) => void }) {
  const nextOrder = filters.sortOrder === "asc" ? "desc" : "asc";
  return (
    <section aria-label="Search and filter tournaments" className="tournament-filters">
      <label className="tournament-filter tournament-filter--search"><span>Search tournaments</span><Input onChange={(event) => onChange({ search: event.target.value })} placeholder="Name, code, venue, or city" value={filters.search} /></label>
      <label className="tournament-filter"><span>Status</span><Select onChange={(event) => onChange({ status: event.target.value as TournamentFilterValues["status"] })} value={filters.status}><option value="ALL">All statuses</option><option value="DRAFT">Draft</option><option value="UPCOMING">Upcoming</option><option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></Select></label>
      <label className="tournament-filter"><span>Season</span><Select onChange={(event) => onChange({ season: event.target.value === "ALL" ? "ALL" : Number(event.target.value) })} value={filters.season}><option value="ALL">All seasons</option>{seasons.map((season) => <option key={season} value={season}>Season {season}</option>)}</Select></label>
      <label className="tournament-filter"><span>Visibility</span><Select onChange={(event) => onChange({ visibility: event.target.value as TournamentFilterValues["visibility"] })} value={filters.visibility}><option value="ALL">All visibility</option><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></Select></label>
      <label className="tournament-filter"><span>Sort</span><Select onChange={(event) => onChange({ sortBy: event.target.value as TournamentFilterValues["sortBy"] })} value={filters.sortBy}><option value="startDate">Start date</option><option value="tournamentName">Name</option><option value="seasonNumber">Season</option><option value="createdAt">Date created</option><option value="tournamentStatus">Status</option></Select></label>
      <Button aria-label={`Sort ${nextOrder === "asc" ? "ascending" : "descending"}`} onClick={() => onChange({ sortOrder: nextOrder })} size="small" variant="outline">{filters.sortOrder === "asc" ? "Ascending ↑" : "Descending ↓"}</Button>
    </section>
  );
}
