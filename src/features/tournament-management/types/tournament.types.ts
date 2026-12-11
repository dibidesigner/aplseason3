export const TOURNAMENT_STATUSES = ["DRAFT", "UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"] as const;
export const TOURNAMENT_VISIBILITIES = ["PRIVATE", "PUBLIC"] as const;
export const TOURNAMENT_FORMATS = ["T10", "T20", "CUSTOM"] as const;

export type TournamentStatus = typeof TOURNAMENT_STATUSES[number];
export type TournamentVisibility = typeof TOURNAMENT_VISIBILITIES[number];
export type MatchFormat = typeof TOURNAMENT_FORMATS[number];

export interface PointsConfiguration {
  winPoints: number;
  tiePoints: number;
  noResultPoints: number;
  lossPoints: number;
  nrrEnabled: boolean;
  superOverEnabled: boolean;
}

export interface Tournament {
  id: string;
  tournamentName: string;
  tournamentCode: string;
  seasonNumber: number;
  tournamentLogo: string | null;
  description: string;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  totalTeams: number;
  totalOvers: number;
  matchFormat: MatchFormat;
  customOvers: number | null;
  maximumPlayingXI: number;
  maximumSubstitutePlayers: number;
  tournamentStatus: TournamentStatus;
  visibility: TournamentVisibility;
  pointsConfiguration: PointsConfiguration;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface TournamentFilters {
  search: string;
  status: TournamentStatus | "ALL";
  season: number | "ALL";
  visibility: TournamentVisibility | "ALL";
  page: number;
  pageSize: number;
  sortBy: "tournamentName" | "seasonNumber" | "startDate" | "createdAt" | "tournamentStatus";
  sortOrder: "asc" | "desc";
}

export interface TournamentListResult {
  tournaments: Tournament[];
  pagination: { page: number; pageSize: number; totalTournaments: number; totalPages: number };
  statistics: { totalTournaments: number; activeTournaments: number; upcomingTournaments: number; completedTournaments: number };
  seasons: number[];
}

export interface TournamentActivityLogEntry {
  id: string;
  action: "TOURNAMENT_CREATED" | "TOURNAMENT_UPDATED" | "TOURNAMENT_PUBLISHED" | "TOURNAMENT_UNPUBLISHED" | "TOURNAMENT_ARCHIVED" | "TOURNAMENT_STATUS_CHANGED" | "TOURNAMENT_DELETED";
  tournamentId: string;
  tournamentName: string;
  performedById: string;
  performedByName: string;
  timestamp: string;
}

export interface TournamentOverviewStatistics {
  registeredTeams: number | null;
  totalPlayers: number | null;
  totalMatches: number | null;
  liveMatches: number | null;
  completedMatches: number | null;
  upcomingMatches: number | null;
}
