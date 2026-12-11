import { Card } from "@/components/ui/Display";
import type { PlayerStatistics as PlayerStatisticsData } from "@/features/player-management/types/player.types";
export function PlayerStatistics({ statistics }: { statistics: PlayerStatisticsData | undefined }) {
  const stats = statistics?.batting;
  return <Card className="player-statistics-panel"><div className="player-statistics__notice">{statistics?.message ?? "Statistics will be available after match records are added."}</div>
    <section><h3>Batting</h3><div className="player-career-grid">{metric("Matches", stats?.matches)}{metric("Innings", stats?.innings)}{metric("Total runs", stats?.runs)}{metric("Highest score", stats?.highestScore)}{metric("Average", stats?.average)}{metric("Strike rate", stats?.strikeRate)}{metric("Fours", stats?.fours)}{metric("Sixes", stats?.sixes)}{metric("Half-centuries", stats?.halfCenturies)}{metric("Centuries", stats?.centuries)}</div></section>
    <section><h3>Bowling</h3><div className="player-career-grid">{metric("Overs", statistics?.bowling.overs)}{metric("Runs conceded", statistics?.bowling.runsConceded)}{metric("Wickets", statistics?.bowling.wickets)}{metric("Average", statistics?.bowling.average)}{metric("Economy", statistics?.bowling.economyRate)}{metric("Best bowling", statistics?.bowling.bestBowling)}{metric("Maidens", statistics?.bowling.maidens)}</div></section>
    <section><h3>Fielding</h3><div className="player-career-grid">{metric("Catches", statistics?.fielding.catches)}{metric("Run outs", statistics?.fielding.runOuts)}{metric("Stumpings", statistics?.fielding.stumpings)}</div></section>
  </Card>;
}
function metric(label: string, value: number | string | undefined) { return <div className="player-career-metric" key={label}><strong>{value ?? 0}</strong><span>{label}</span></div>; }
