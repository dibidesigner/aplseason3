import { Activity, ArrowRight, CalendarDays, CircleDot, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { SectionHeading } from "@/components/common/SectionHeading";
import { SampleDataNotice } from "@/components/common/SampleDataNotice";
import { PublicPageContainer } from "@/components/layout/PublicPageContainer";
import { EmptyState } from "@/components/ui/Display";
import { DEVELOPMENT_MATCHES, DEVELOPMENT_TEAMS } from "@/features/tournament-management/data/developmentTournamentData";
import { CompletedMatchCard } from "@/features/match-management/components/CompletedMatchCard";
import { LiveMatchCard } from "@/features/match-management/components/LiveMatchCard";
import { UpcomingMatchCard } from "@/features/match-management/components/UpcomingMatchCard";
import { TeamCard } from "@/features/team-management/components/TeamCard";

export default function HomePage() {
  const liveMatches = DEVELOPMENT_MATCHES.filter((match) => match.status === "live");
  const upcomingMatches = DEVELOPMENT_MATCHES.filter((match) => match.status === "upcoming");
  const completedMatches = DEVELOPMENT_MATCHES.filter((match) => match.status === "completed");

  return (
    <PublicPageContainer className="home-main">
      <SampleDataNotice />
      <section aria-labelledby="welcome-heading" className="home-hero">
        <div>
          <p className="section-eyebrow"><CircleDot aria-hidden="true" size={14} /> Community cricket, follow every ball</p>
          <h1 id="welcome-heading">Welcome to <span>APL Season 3</span></h1>
          <p className="home-hero__description">Follow the fixtures, teams, results, and every big moment from the APL season.</p>
          <Link className="ui-button ui-button--primary" href="/matches">Explore matches <ArrowRight aria-hidden="true" size={17} /></Link>
        </div>
        <div aria-label="Tournament information" className="hero-tournament-card">
          <Trophy aria-hidden="true" size={26} />
          <p className="hero-tournament-card__label">THE TOURNAMENT</p>
          <h2>APL<br />Season 3</h2>
          <p>One season. Every delivery counts.</p>
          <span aria-hidden="true" className="hero-tournament-card__number">03</span>
        </div>
      </section>

      <section aria-labelledby="live-matches-heading" className="section-stack" id="live-matches">
        <SectionHeading description="Follow the action as it happens." eyebrow="IN PLAY" id="live-matches-heading" title="Live matches" />
        {liveMatches.length > 0 ? <div className="match-grid">{liveMatches.map((match) => <LiveMatchCard key={match.id} match={match} />)}</div> : <EmptyState description="Live match updates will appear here." icon={<Activity />} title="No live matches right now" />}
      </section>

      <section aria-labelledby="upcoming-heading" className="section-stack" id="upcoming-matches" style={{ marginTop: "var(--space-10)" }}>
        <SectionHeading description="Plan your next match day." eyebrow="FIXTURES" id="upcoming-heading" title="Upcoming matches" />
        {upcomingMatches.length > 0 ? <div className="match-grid">{upcomingMatches.map((match) => <UpcomingMatchCard key={match.id} match={match} />)}</div> : <EmptyState description="Upcoming matches will appear here when the schedule is announced." icon={<CalendarDays />} title="No upcoming fixtures yet" />}
      </section>

      <section aria-labelledby="recent-results-heading" className="section-stack" style={{ marginTop: "var(--space-10)" }}>
        <SectionHeading description="Catch up on the latest results." eyebrow="FINAL SCORES" id="recent-results-heading" title="Recent results" />
        {completedMatches.length > 0 ? <div className="match-grid">{completedMatches.map((match) => <CompletedMatchCard key={match.id} match={match} />)}</div> : <EmptyState description="Completed match results will appear here." icon={<Trophy />} title="No results recorded yet" />}
      </section>

      <section aria-labelledby="teams-heading" className="section-stack" style={{ marginTop: "var(--space-10)" }}>
        <SectionHeading description="Meet the teams taking part this season." eyebrow="THE CLUBS" id="teams-heading" title="Teams" />
        <div className="team-grid">{DEVELOPMENT_TEAMS.map((team) => <TeamCard key={team.id} team={team} />)}</div>
        <Link className="ui-button ui-button--outline" href="/teams" style={{ justifySelf: "start" }}><Users aria-hidden="true" size={16} /> View all teams</Link>
      </section>
    </PublicPageContainer>
  );
}
