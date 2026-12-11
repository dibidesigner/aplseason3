import { Activity, CalendarDays, CheckCircle2, Shield, Trophy, Users } from "lucide-react";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Card, DataTable, type DataTableColumn, StatusBadge } from "@/components/ui/Display";
import { DEVELOPMENT_DASHBOARD_STATS, DEVELOPMENT_MATCHES } from "@/features/tournament-management/data/developmentTournamentData";
import type { TournamentMatch } from "@/types/tournament";

const DASHBOARD_STAT_ICONS = [CalendarDays, Activity, CalendarDays, CheckCircle2, Shield, Users] as const;

const RECENT_MATCH_COLUMNS: DataTableColumn<TournamentMatch>[] = [
  { header: "Match", cell: (match) => `${match.homeTeam.abbreviation} vs ${match.awayTeam.abbreviation}` },
  { header: "Date", cell: (match) => match.scheduledAt.split(" · ")[0] },
  { header: "Result", cell: (match) => match.summary ?? "Awaiting result" },
];

export default function AdminDashboardPage() {
  const recentMatches = DEVELOPMENT_MATCHES.filter((match) => match.status === "completed");
  const upcomingMatches = DEVELOPMENT_MATCHES.filter((match) => match.status === "upcoming");

  return (
    <>
      <SectionHeading description="A quick view of the APL Season 3 tournament." eyebrow="DEVELOPMENT SAMPLE DATA" title="Season at a glance" />
      <section aria-label="Tournament summary" className="admin-dashboard-grid">
        {DEVELOPMENT_DASHBOARD_STATS.map((stat, index) => {
          const Icon = DASHBOARD_STAT_ICONS[index];
          return (
            <Card className="dashboard-stat" key={stat.label}>
              <div className="dashboard-stat__top"><span>{stat.label}</span><span className="dashboard-stat__icon"><Icon aria-hidden="true" size={19} /></span></div>
              <strong className="dashboard-stat__value">{stat.value}</strong>
              <span className="dashboard-stat__note">{stat.note}</span>
            </Card>
          );
        })}
      </section>

      <div className="dashboard-columns">
        <Card className="dashboard-panel">
          <div className="dashboard-panel__header"><h2>Recent matches</h2><StatusBadge label="Sample data" /></div>
          <DataTable columns={RECENT_MATCH_COLUMNS} getRowKey={(match) => match.id} label="Recent tournament matches" rows={recentMatches} />
        </Card>
        <Card className="dashboard-panel">
          <div className="dashboard-panel__header"><h2>Upcoming fixtures</h2><StatusBadge label="Sample data" /></div>
          <div className="dashboard-overview">
            {upcomingMatches.map((match) => (
              <div className="overview-row" key={match.id}>
                <span>{match.scheduledAt.split(" · ")[0]}</span>
                <strong>{match.homeTeam.abbreviation} vs {match.awayTeam.abbreviation}</strong>
              </div>
            ))}
          </div>
        </Card>
        <Card className="dashboard-panel">
          <div className="dashboard-panel__header"><h2>Tournament overview</h2><Trophy aria-hidden="true" size={18} /></div>
          <div className="dashboard-overview">
            <div className="overview-row"><span>Tournament</span><strong>APL Season 3</strong></div>
            <div className="overview-row"><span>Format</span><strong>Twenty20</strong></div>
            <div className="overview-row"><span>Teams</span><strong>4 participating</strong></div>
            <div className="overview-row"><span>Score managed by</span><strong>Dibi Hembram</strong></div>
          </div>
        </Card>
      </div>
    </>
  );
}
