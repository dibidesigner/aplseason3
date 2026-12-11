import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/Display";

const ADMIN_PLACEHOLDERS: Record<string, { title: string; description: string }> = {
  matches: { title: "Matches", description: "Match management will be introduced in a later development phase." },
  "live-scoring": { title: "Live Scoring", description: "Live scoring tools will be introduced in a later development phase." },
  "points-table": { title: "Points Table", description: "Standings management will be introduced in a later development phase." },
  teams: { title: "Teams", description: "Team management will be introduced in a later development phase." },
  players: { title: "Players", description: "Player management will be introduced in a later development phase." },
  "player-statistics": { title: "Player Statistics", description: "Player reports will be introduced in a later development phase." },
  "match-history": { title: "Match History", description: "Match history reports will be introduced in a later development phase." },
  settings: { title: "Application Settings", description: "Application settings will be introduced in a later development phase." },
  profile: { title: "My Profile", description: "Profile management will be introduced in a later development phase." },
};

export function generateStaticParams() {
  return Object.keys(ADMIN_PLACEHOLDERS).map((section) => ({ section: [section] }));
}

export default async function AdminSectionPage({ params }: PageProps<"/admin/[...section]">) {
  const { section } = await params;
  const placeholder = ADMIN_PLACEHOLDERS[section[0]];

  if (!placeholder) notFound();

  return <EmptyState description={placeholder.description} title={placeholder.title} />;
}
