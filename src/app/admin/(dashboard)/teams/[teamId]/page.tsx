import { TeamDetails } from "@/features/team-management/components/TeamDetails";
export default async function TeamDetailsPage({ params }: { params: Promise<{ teamId: string }> }) { return <TeamDetails teamId={(await params).teamId} />; }
