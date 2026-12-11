export interface TournamentTeam {
  id: string;
  name: string;
  abbreviation: string;
  location: string;
}

export type MatchStatus = "live" | "upcoming" | "completed";

export interface TournamentMatch {
  id: string;
  status: MatchStatus;
  homeTeam: TournamentTeam;
  awayTeam: TournamentTeam;
  scheduledAt: string;
  venue: string;
  format: string;
  homeScore?: string;
  awayScore?: string;
  summary?: string;
}
