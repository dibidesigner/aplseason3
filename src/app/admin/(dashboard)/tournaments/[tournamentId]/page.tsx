import { Suspense } from "react";
import { LoadingSpinner } from "@/components/ui/Display";
import { TournamentDetails } from "@/features/tournament-management/components/TournamentDetails";

export default function TournamentDetailsPage({ params }: { params: Promise<{ tournamentId: string }> }) {
  return <Suspense fallback={<LoadingSpinner label="Loading tournament" />}><ResolvedTournamentDetails params={params} /></Suspense>;
}

async function ResolvedTournamentDetails({ params }: { params: Promise<{ tournamentId: string }> }) {
  const { tournamentId } = await params;
  return <TournamentDetails tournamentId={tournamentId} />;
}
