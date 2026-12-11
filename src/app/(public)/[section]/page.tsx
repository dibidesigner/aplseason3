import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/common/SectionHeading";
import { SampleDataNotice } from "@/components/common/SampleDataNotice";
import { PublicPageContainer } from "@/components/layout/PublicPageContainer";
import { EmptyState } from "@/components/ui/Display";
import { CompletedMatchCard } from "@/features/match-management/components/CompletedMatchCard";
import { LiveMatchCard } from "@/features/match-management/components/LiveMatchCard";
import { UpcomingMatchCard } from "@/features/match-management/components/UpcomingMatchCard";
import { DEVELOPMENT_MATCHES, DEVELOPMENT_TEAMS } from "@/features/tournament-management/data/developmentTournamentData";
import { TeamCard } from "@/features/team-management/components/TeamCard";

const PUBLIC_SECTIONS = ["matches", "teams", "players", "points-table"] as const;
type PublicSection = typeof PUBLIC_SECTIONS[number];

const SECTION_TITLES: Record<PublicSection, string> = {
  matches: "Matches",
  teams: "Teams",
  players: "Players",
  "points-table": "Points Table",
};

export function generateStaticParams() {
  return PUBLIC_SECTIONS.map((section) => ({ section }));
}

export default async function PublicSectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;

  if (!PUBLIC_SECTIONS.includes(section as PublicSection)) notFound();

  const activeSection = section as PublicSection;
  const sectionTitle = SECTION_TITLES[activeSection];

  return (
    <PublicPageContainer className="public-placeholder">
      <SectionHeading description={`APL Season 3 ${sectionTitle.toLowerCase()} and tournament updates.`} eyebrow="APL SEASON 3" title={sectionTitle} />
      {(activeSection === "matches" || activeSection === "teams") && <SampleDataNotice />}
      {activeSection === "matches" && (
        <div className="section-stack">
          {DEVELOPMENT_MATCHES.filter((match) => match.status === "live").map((match) => <LiveMatchCard key={match.id} match={match} />)}
          {DEVELOPMENT_MATCHES.filter((match) => match.status === "upcoming").map((match) => <UpcomingMatchCard key={match.id} match={match} />)}
          {DEVELOPMENT_MATCHES.filter((match) => match.status === "completed").map((match) => <CompletedMatchCard key={match.id} match={match} />)}
        </div>
      )}
      {activeSection === "teams" && <div className="team-grid">{DEVELOPMENT_TEAMS.map((team) => <TeamCard key={team.id} team={team} />)}</div>}
      {activeSection === "players" && <EmptyState description="Player profiles will be available when tournament data is introduced." title="Player profiles are coming soon" />}
      {activeSection === "points-table" && <EmptyState description="Tournament standings will appear here when official results are available." title="Points table is not available yet" />}
    </PublicPageContainer>
  );
}
