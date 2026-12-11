import { CalendarDays, MapPin } from "lucide-react";
import type { TournamentMatch } from "@/types/tournament";
import { Card, StatusBadge } from "@/components/ui/Display";

interface UpcomingMatchCardProps {
  match: TournamentMatch;
}

export function UpcomingMatchCard({ match }: UpcomingMatchCardProps) {
  return (
    <Card className="match-card">
      <div className="match-card__top"><StatusBadge label="Upcoming" /><span className="match-card__meta">{match.format}</span></div>
      <div className="match-card__teams">
        <div className="match-card__team"><span className="match-card__team-name">{match.homeTeam.name}</span><span className="match-card__score">vs</span></div>
        <div className="match-card__team"><span className="match-card__team-name">{match.awayTeam.name}</span></div>
      </div>
      <p className="match-card__summary"><CalendarDays aria-hidden="true" size={14} /> {match.scheduledAt}</p>
      <p className="match-card__summary"><MapPin aria-hidden="true" size={14} /> {match.venue}</p>
    </Card>
  );
}
