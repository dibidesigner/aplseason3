import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/Display";

export function apiErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "data" in error) { const response = error.data; if (typeof response === "object" && response !== null && "error" in response && typeof response.error === "object" && response.error !== null && "message" in response.error) return String(response.error.message); }
  return "The request could not be completed. Please try again.";
}
export function TeamStatusBadge({ status }: { status: "ACTIVE" | "INACTIVE" }) { return <StatusBadge label={status === "ACTIVE" ? "Active" : "Inactive"} status={status === "ACTIVE" ? "active" : "neutral"} />; }
export function Statistic({ label, value, icon }: { label: string; value: number; icon: ReactNode }) { return <div className="team-stat-card"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div>; }
