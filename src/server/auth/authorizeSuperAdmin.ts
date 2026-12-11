import "server-only";

import type { User } from "@/features/user-management/types/user.types";
import { AuthenticationConfigurationError, getCurrentAdminUser } from "@/server/auth/adminSession";
import { UserStoreUnavailableError } from "@/server/repositories/developmentUserStore";

export type SuperAdminAuthorizationResult =
  | { authorized: true; user: User }
  | { authorized: false; status: 401 | 403 | 503; code: string; message: string };

export async function authorizeSuperAdmin(): Promise<SuperAdminAuthorizationResult> {
  try {
    const user = await getCurrentAdminUser();

    if (!user) {
      return { authorized: false, status: 401, code: "UNAUTHENTICATED", message: "Sign in to continue." };
    }

    if (user.role !== "SUPER_ADMIN") {
      return { authorized: false, status: 403, code: "FORBIDDEN", message: "SUPER_ADMIN access is required for user management." };
    }

    return { authorized: true, user };
  } catch (error) {
    if (error instanceof AuthenticationConfigurationError || error instanceof UserStoreUnavailableError) {
      return { authorized: false, status: 503, code: "AUTH_CONFIGURATION_REQUIRED", message: "Admin access is not configured on this server." };
    }

    return { authorized: false, status: 503, code: "AUTH_UNAVAILABLE", message: "Admin access is temporarily unavailable." };
  }
}
