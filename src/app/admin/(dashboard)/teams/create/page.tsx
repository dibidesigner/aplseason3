import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/Display";
import { TeamForm } from "@/features/team-management/components/TeamForm";
import { getCurrentAdminUser } from "@/server/auth/adminSession";
export default async function CreateTeamPage() { const user = await getCurrentAdminUser(); if (!user) redirect("/admin/login"); if (user.role !== "SUPER_ADMIN") redirect("/admin/teams"); return <><PageHeader title="Create team" eyebrow="TEAM MANAGEMENT" description="Register a team in a draft, upcoming or active tournament." /><TeamForm /></>; }
