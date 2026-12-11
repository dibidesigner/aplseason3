import { StatusBadge } from "@/components/ui/Display";
import type { TournamentStatus, TournamentVisibility } from "@/features/tournament-management/types/tournament.types";

const STATUS_LABELS: Record<TournamentStatus, string> = {
  DRAFT: "Draft", UPCOMING: "Upcoming", ACTIVE: "Active", COMPLETED: "Completed", CANCELLED: "Cancelled",
};

export function TournamentStatusBadge({ status }: { status: TournamentStatus }) {
  const tone = status === "ACTIVE" ? "live" : status === "UPCOMING" ? "active" : "neutral";
  return <StatusBadge label={STATUS_LABELS[status]} showDot={status === "ACTIVE"} status={tone} />;
}

export function TournamentVisibilityBadge({ visibility }: { visibility: TournamentVisibility }) {
  return <StatusBadge label={visibility === "PUBLIC" ? "Public" : "Private"} status={visibility === "PUBLIC" ? "active" : "neutral"} />;
}
