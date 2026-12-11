import { Suspense } from "react";
import { PublicPageContainer } from "@/components/layout/PublicPageContainer";
import { LoadingSpinner } from "@/components/ui/Display";
import { PublicTournamentDetails } from "@/features/tournament-management/components/PublicTournamentDetails";

export default function PublicTournamentDetailsPage({ params }: { params: Promise<{ tournamentId: string }> }) {
  return <PublicPageContainer><Suspense fallback={<LoadingSpinner label="Loading public tournament" />}><ResolvedPublicTournament params={params} /></Suspense></PublicPageContainer>;
}

async function ResolvedPublicTournament({ params }: { params: Promise<{ tournamentId: string }> }) {
  const { tournamentId } = await params;
  return <PublicTournamentDetails tournamentId={tournamentId} />;
}
