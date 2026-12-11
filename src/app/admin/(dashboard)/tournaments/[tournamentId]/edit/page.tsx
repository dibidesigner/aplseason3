import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoadingSpinner, PageHeader } from "@/components/ui/Display";
import { TournamentForm } from "@/features/tournament-management/components/TournamentForm";
import { getCurrentAdminUser } from "@/server/auth/adminSession";

export default function EditTournamentPage({ params }: { params: Promise<{ tournamentId: string }> }) {
  return <><PageHeader description="Update tournament information and rules. Status and visibility use separate, validated actions." eyebrow="TOURNAMENT MANAGEMENT" title="Edit tournament" /><Suspense fallback={<LoadingSpinner label="Loading tournament settings" />}><ResolvedTournamentForm params={params} /></Suspense></>;
}

async function ResolvedTournamentForm({ params }: { params: Promise<{ tournamentId: string }> }) {
  const currentUser = await getCurrentAdminUser();
  if (!currentUser) redirect("/admin/login");
  if (currentUser.role !== "SUPER_ADMIN") redirect("/admin/tournaments");
  const { tournamentId } = await params;
  return <TournamentForm tournamentId={tournamentId} />;
}
