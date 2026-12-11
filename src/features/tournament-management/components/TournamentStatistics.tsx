import { Card } from "@/components/ui/Display";

interface TournamentStatisticsProps {
  totalTournaments: number;
  activeTournaments: number;
  upcomingTournaments: number;
  completedTournaments: number;
}

export function TournamentStatistics(props: TournamentStatisticsProps) {
  const stats = [
    ["Total tournaments", props.totalTournaments],
    ["Active", props.activeTournaments],
    ["Upcoming", props.upcomingTournaments],
    ["Completed", props.completedTournaments],
  ] as const;
  return <section aria-label="Tournament statistics" className="tournament-stat-grid">
    {stats.map(([label, count]) => <Card className="tournament-stat" key={label}><span>{label}</span><strong>{count}</strong></Card>)}
  </section>;
}
