export const TEAM_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export const PLAYING_ROLES = ["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const;
export const MEMBERSHIP_STATUSES = ["ACTIVE", "INACTIVE", "RELEASED"] as const;

export type TeamStatus = typeof TEAM_STATUSES[number];
export type PlayingRole = typeof PLAYING_ROLES[number];
export type MembershipStatus = typeof MEMBERSHIP_STATUSES[number];

export interface Team {
  id: string; tournamentId: string; teamName: string; shortName: string; teamCode: string;
  teamLogo: string | null; teamDescription: string; teamCaptainId: string | null; teamViceCaptainId: string | null;
  homeVenue: string; jerseyPrimaryColor: string; jerseySecondaryColor: string; teamStatus: TeamStatus;
  createdAt: string; updatedAt: string;
}

export interface TeamMembership {
  id: string; tournamentId: string; teamId: string; playerId: string; jerseyNumber: number;
  playingRole: PlayingRole; membershipStatus: MembershipStatus; joinedAt: string; createdAt: string; updatedAt: string;
  availability: import("@/features/player-management/types/player.types").PlayerAvailability;
}

export interface TeamListFilters {
  search: string; tournamentId: string; status: TeamStatus | "ALL"; page: number; pageSize: number;
  sortBy: "teamName" | "createdAt" | "teamStatus"; sortOrder: "asc" | "desc";
}

export interface TeamListResult {
  teams: Array<Team & { tournamentName: string; captainName: string | null; playerCount: number }>;
  pagination: { page: number; pageSize: number; totalTeams: number; totalPages: number };
  statistics: { totalTeams: number; activeTeams: number; inactiveTeams: number; totalPlayers: number };
}
