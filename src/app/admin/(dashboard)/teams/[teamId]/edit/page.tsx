import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/Display";
import { TeamForm } from "@/features/team-management/components/TeamForm";
import { getCurrentAdminUser } from "@/server/auth/adminSession";
export default async function EditTeamPage({ params }: { params: Promise<{ teamId: string }> }) { const user = await getCurrentAdminUser(); if (!user) redirect("/admin/login"); if (user.role !== "SUPER_ADMIN") redirect("/admin/teams"); const { teamId } = await params; return <><PageHeader title="Edit team" eyebrow="TEAM MANAGEMENT" description="Update this team’s information and tournament registration." /><TeamForm teamId={teamId} /></>; }
