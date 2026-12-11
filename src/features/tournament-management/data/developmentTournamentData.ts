import type { TournamentMatch, TournamentTeam } from "@/types/tournament";

/** Display-only fixtures for the initial interface; replace with server data in a later phase. */
export const DEVELOPMENT_TEAMS: TournamentTeam[] = [
  { id: "team-river-riders", name: "River Riders", abbreviation: "RR", location: "Riverside" },
  { id: "team-hill-strikers", name: "Hill Strikers", abbreviation: "HS", location: "Highland" },
  { id: "team-coastal-kings", name: "Coastal Kings", abbreviation: "CK", location: "Coastside" },
  { id: "team-valley-warriors", name: "Valley Warriors", abbreviation: "VW", location: "Green Valley" },
];

export const DEVELOPMENT_MATCHES: TournamentMatch[] = [
  {
    id: "match-001",
    status: "live",
    homeTeam: DEVELOPMENT_TEAMS[0],
    awayTeam: DEVELOPMENT_TEAMS[1],
    scheduledAt: "Dec 11, 2026 · 2:30 PM",
    venue: "APL Community Ground",
    format: "T20",
    homeScore: "142/4 (16.2)",
    awayScore: "Target 181",
    summary: "River Riders need 39 runs from 22 balls.",
  },
  {
    id: "match-002",
    status: "upcoming",
    homeTeam: DEVELOPMENT_TEAMS[2],
    awayTeam: DEVELOPMENT_TEAMS[3],
    scheduledAt: "Dec 13, 2026 · 10:00 AM",
    venue: "APL Community Ground",
    format: "T20",
  },
  {
    id: "match-003",
    status: "completed",
    homeTeam: DEVELOPMENT_TEAMS[1],
    awayTeam: DEVELOPMENT_TEAMS[2],
    scheduledAt: "Dec 9, 2026 · 10:00 AM",
    venue: "North Field",
    format: "T20",
    homeScore: "168/7",
    awayScore: "151/9",
    summary: "Hill Strikers won by 17 runs.",
  },
  {
    id: "match-004",
    status: "completed",
    homeTeam: DEVELOPMENT_TEAMS[3],
    awayTeam: DEVELOPMENT_TEAMS[0],
    scheduledAt: "Dec 8, 2026 · 2:30 PM",
    venue: "East Oval",
    format: "T20",
    homeScore: "132/8",
    awayScore: "133/5",
    summary: "River Riders won by 5 wickets.",
  },
];

export const DEVELOPMENT_DASHBOARD_STATS = [
  { label: "Total matches", value: "12", note: "Across the season" },
  { label: "Live matches", value: "1", note: "Currently in progress" },
  { label: "Upcoming matches", value: "7", note: "Next fixture Dec 13" },
  { label: "Completed matches", value: "4", note: "Results recorded" },
  { label: "Total teams", value: "4", note: "Registered for APL 3" },
  { label: "Total players", value: "48", note: "Across all teams" },
] as const;
