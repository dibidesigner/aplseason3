export const PLAYER_ROLES = ["BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const;
export const BATTING_STYLES = ["RIGHT_HANDED", "LEFT_HANDED"] as const;
export const BOWLING_STYLES = ["RIGHT_ARM_FAST", "RIGHT_ARM_MEDIUM", "RIGHT_ARM_SPIN", "LEFT_ARM_FAST", "LEFT_ARM_MEDIUM", "LEFT_ARM_SPIN", "NONE", "OTHER"] as const;
export const PLAYING_SKILLS = ["BATTING", "BOWLING", "FIELDING", "WICKET_KEEPING", "CAPTAINCY"] as const;
export const PLAYER_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export const PLAYER_AVAILABILITIES = ["AVAILABLE", "UNAVAILABLE", "INJURED", "RETIRED"] as const;

export type PlayerRole = typeof PLAYER_ROLES[number];
export type BattingStyle = typeof BATTING_STYLES[number];
export type BowlingStyle = typeof BOWLING_STYLES[number];
export type PlayingSkill = typeof PLAYING_SKILLS[number];
export type PlayerStatus = typeof PLAYER_STATUSES[number];
export type PlayerAvailability = typeof PLAYER_AVAILABILITIES[number];

export interface Player {
  id: string; playerCode: string; fullName: string; displayName: string; profileImage: string | null;
  dateOfBirth: string | null; mobileNumber: string | null; email: string | null; city: string;
  playerRole: PlayerRole; battingStyle: BattingStyle; bowlingStyle: BowlingStyle; playingSkills: PlayingSkill[];
  biography: string; playerStatus: PlayerStatus; createdAt: string; updatedAt: string;
}

export type PublicPlayer = Pick<Player, "id" | "playerCode" | "fullName" | "displayName" | "profileImage" | "city" | "playerRole" | "battingStyle" | "bowlingStyle" | "playingSkills" | "biography" | "playerStatus">;

export interface PlayerMembershipView {
  id: string; playerId: string; tournamentId: string; tournamentName: string; teamId: string; teamName: string;
  teamLogo: string | null; jerseyNumber: number; playingRole: import("@/features/team-management/types/team.types").PlayingRole;
  membershipStatus: import("@/features/team-management/types/team.types").MembershipStatus;
  availability: PlayerAvailability; joinedAt: string; createdAt: string; updatedAt: string;
}

export interface PlayerListFilters {
  search: string; role: PlayerRole | "ALL"; status: PlayerStatus | "ALL"; tournamentId: string; teamId: string;
  page: number; pageSize: number; sortBy: "fullName" | "playerCode" | "playerRole" | "createdAt"; sortOrder: "asc" | "desc";
}
export interface PlayerListResult {
  players: Array<Player & { memberships: Array<Pick<PlayerMembershipView, "teamId" | "teamName" | "tournamentId" | "tournamentName" | "membershipStatus" | "availability">>; activeMembershipCount: number }>;
  pagination: { page: number; pageSize: number; totalPlayers: number; totalPages: number };
  statistics: { totalPlayers: number; activePlayers: number; inactivePlayers: number; allRounders: number };
}

export interface PlayerStatistics {
  available: false; batting: { matches: number; innings: number; runs: number; highestScore: number; average: number; strikeRate: number; fours: number; sixes: number; halfCenturies: number; centuries: number };
  bowling: { overs: number; runsConceded: number; wickets: number; average: number; economyRate: number; bestBowling: string; maidens: number };
  fielding: { catches: number; runOuts: number; stumpings: number }; message: string;
}
