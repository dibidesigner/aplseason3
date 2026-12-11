import { PageHeader } from "@/components/ui/Display";
import { TournamentForm } from "@/features/tournament-management/components/TournamentForm";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/server/auth/adminSession";

export default async function CreateTournamentPage() {
  const currentUser = await getCurrentAdminUser();
  if (!currentUser) redirect("/admin/login");
  if (currentUser.role !== "SUPER_ADMIN") redirect("/admin/tournaments");
  return <><PageHeader description="Set the schedule, venue, match format and tournament rules." eyebrow="TOURNAMENT MANAGEMENT" title="Create tournament" /><TournamentForm /></>;
}
