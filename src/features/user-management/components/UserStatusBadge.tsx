import { StatusBadge } from "@/components/ui/Display";
import type { UserStatus } from "@/features/user-management/types/user.types";

interface UserStatusBadgeProps {
  status: UserStatus;
}

export function UserStatusBadge({ status }: UserStatusBadgeProps) {
  return <StatusBadge label={status === "ACTIVE" ? "Active" : "Inactive"} status={status === "ACTIVE" ? "active" : "neutral"} />;
}
