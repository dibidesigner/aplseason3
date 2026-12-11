import { Card } from "@/components/ui/Display";
import type { TournamentTeam } from "@/types/tournament";

/** Presentation-only legacy card used by the existing public sample fixtures. */
export function TeamCard({ team }: { team: TournamentTeam }) {
  return <Card className="team-card" variant="flat"><span aria-hidden="true" className="team-card__mark">{team.abbreviation}</span><span className="team-card__copy"><strong>{team.name}</strong><small>{team.location}</small></span></Card>;
}
