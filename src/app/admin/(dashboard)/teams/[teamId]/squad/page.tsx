import { TeamSquad } from "@/features/team-management/components/TeamSquad";
export default async function TeamSquadPage({ params }: { params: Promise<{ teamId: string }> }) { return <TeamSquad teamId={(await params).teamId} />; }
