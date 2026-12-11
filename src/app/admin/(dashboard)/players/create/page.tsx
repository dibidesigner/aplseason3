import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/Display";
import { PlayerForm } from "@/features/player-management/components/PlayerForm";
import { getCurrentAdminUser } from "@/server/auth/adminSession";
export default async function CreatePlayerPage() { const user = await getCurrentAdminUser(); if (!user) redirect("/admin/login"); if (user.role !== "SUPER_ADMIN") redirect("/admin/players"); return <><PageHeader title="Add new player" eyebrow="PLAYER MANAGEMENT" description="Create a reusable player profile for tournament registrations." /><PlayerForm /></>; }
