import "server-only";

import type { User } from "@/features/user-management/types/user.types";
import { AuthenticationConfigurationError, getCurrentAdminUser } from "@/server/auth/adminSession";
import { UserStoreUnavailableError } from "@/server/repositories/developmentUserStore";

export type AdminAuthorizationResult =
  | { authorized: true; user: User }
  | { authorized: false; status: 401 | 503; code: string; message: string };

export async function authorizeAdmin(): Promise<AdminAuthorizationResult> {
  try {
    const user = await getCurrentAdminUser();
    if (!user || user.status !== "ACTIVE") return { authorized: false, status: 401, code: "UNAUTHENTICATED", message: "Sign in to continue." };
    return { authorized: true, user };
  } catch (error) {
    if (error instanceof AuthenticationConfigurationError || error instanceof UserStoreUnavailableError) {
      return { authorized: false, status: 503, code: "AUTH_CONFIGURATION_REQUIRED", message: "Admin access is not configured on this server." };
    }
    return { authorized: false, status: 503, code: "AUTH_UNAVAILABLE", message: "Admin access is temporarily unavailable." };
  }
}
