import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/Display";
import { PlayerForm } from "@/features/player-management/components/PlayerForm";
import { getCurrentAdminUser } from "@/server/auth/adminSession";
export default async function EditPlayerPage({ params }: { params: Promise<{ playerId: string }> }) { const user = await getCurrentAdminUser(); if (!user) redirect("/admin/login"); if (user.role !== "SUPER_ADMIN") redirect("/admin/players"); const { playerId } = await params; return <><PageHeader title="Edit player profile" eyebrow="PLAYER MANAGEMENT" description="Update player details, skills, and availability." /><PlayerForm playerId={playerId} /></>; }
