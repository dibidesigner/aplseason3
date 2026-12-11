import { PlayerDetails } from "@/features/player-management/components/PlayerDetails";
export default async function PlayerTeamsPage({ params }: { params: Promise<{ playerId: string }> }) { return <PlayerDetails playerId={(await params).playerId} showMembershipsOnly />; }
