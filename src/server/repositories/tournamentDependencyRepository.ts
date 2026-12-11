import "server-only";
import type { Team } from "@/features/team-management/types/team.types";

export interface TournamentDependencyCounts {
  teams: number;
  matches: number;
  unfinishedMatches: number;
}

/** Team and match repositories do not exist yet, so the development adapter has no related records. */
export function getTournamentDependencyCounts(tournamentId: string, teams: Array<Team & { deletedAt: string | null }> = []): TournamentDependencyCounts {
  return { teams: teams.filter((team) => team.tournamentId === tournamentId && team.deletedAt === null).length, matches: 0, unfinishedMatches: 0 };
}
