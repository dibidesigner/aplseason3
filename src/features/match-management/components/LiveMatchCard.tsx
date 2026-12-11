import { Activity } from "lucide-react";
import type { TournamentMatch } from "@/types/tournament";
import { Card, StatusBadge } from "@/components/ui/Display";

interface LiveMatchCardProps {
  match: TournamentMatch;
}

export function LiveMatchCard({ match }: LiveMatchCardProps) {
  return (
    <Card className="match-card">
      <div className="match-card__top"><StatusBadge label="Live now" showDot status="live" /><span className="match-card__meta">{match.format} · {match.venue}</span></div>
      <div className="match-card__teams">
        <div className="match-card__team"><span className="match-card__team-name">{match.homeTeam.name}</span><span className="match-card__score">{match.homeScore}</span></div>
        <div className="match-card__team"><span className="match-card__team-name">{match.awayTeam.name}</span><span className="match-card__score">{match.awayScore}</span></div>
      </div>
      <p className="match-card__summary"><Activity aria-hidden="true" size={14} /> {match.summary}</p>
    </Card>
  );
}
