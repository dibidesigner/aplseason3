import "server-only";

import { NextResponse } from "next/server";
import { DuplicateUserError, LastActiveSuperAdminError, SelfManagementNotAllowedError, UserNotFoundError } from "@/server/errors/userManagementErrors";
import { RequestValidationError } from "@/server/errors/requestValidationError";
import { UserStoreUnavailableError } from "@/server/repositories/developmentUserStore";
import { AuthenticationConfigurationError } from "@/server/auth/adminSession";
import { DuplicateTournamentCodeError, TournamentHasDependenciesError, TournamentNotFoundError, TournamentTransitionError } from "@/server/errors/tournamentErrors";
import { DuplicateTeamError, PlayerDirectoryUnavailableError, TeamHasDependenciesError, TeamNotFoundError, TeamTransitionError } from "@/server/errors/teamErrors";
import { InvalidTeamLogoError } from "@/server/services/teamLogoStorage";
import { DuplicateJerseyNumberError, DuplicatePlayerCodeError, DuplicatePlayerMembershipError, PlayerHasDependenciesError, PlayerMembershipNotFoundError, PlayerNotFoundError, PlayerTransferRequiredError, PlayerTransitionError } from "@/server/errors/playerErrors";
import { ImageStorageUnavailableError } from "@/server/services/imageStorage";
import { InvalidPlayerImageError } from "@/server/services/playerImageStorage";

export function successResponse<Data>(data: Data, status = 200, message?: string) {
  return NextResponse.json({ success: true, data, ...(message ? { message } : {}) }, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorResponse(code: string, message: string, status: number, details?: Record<string, string[]>) {
  return NextResponse.json({ success: false, error: { code, message, ...(details ? { details } : {}) } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new RequestValidationError({ request: ["Request body must contain valid JSON."] });
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof RequestValidationError) {
    return errorResponse("VALIDATION_ERROR", "Check the highlighted fields and try again.", 400, error.fieldErrors);
  }
  if (error instanceof DuplicateUserError) {
    const label = error.field === "email" ? "Email address" : "Username";
    return errorResponse(`DUPLICATE_${error.field.toUpperCase()}`, `${label} is already in use.`, 409);
  }
  if (error instanceof UserNotFoundError) return errorResponse("USER_NOT_FOUND", error.message, 404);
  if (error instanceof LastActiveSuperAdminError) return errorResponse("LAST_SUPER_ADMIN_REQUIRED", error.message, 409);
  if (error instanceof SelfManagementNotAllowedError) return errorResponse("SELF_MANAGEMENT_NOT_ALLOWED", error.message, 400);
  if (error instanceof DuplicateTournamentCodeError) return errorResponse("DUPLICATE_TOURNAMENT_CODE", error.message, 409);
  if (error instanceof TournamentNotFoundError) return errorResponse("TOURNAMENT_NOT_FOUND", error.message, 404);
  if (error instanceof TournamentHasDependenciesError) return errorResponse("TOURNAMENT_HAS_DEPENDENCIES", error.message, 409);
  if (error instanceof TournamentTransitionError) return errorResponse("INVALID_TOURNAMENT_TRANSITION", error.message, 409);
  if (error instanceof DuplicateTeamError) return errorResponse(`DUPLICATE_${error.field.toUpperCase()}`, error.message, 409);
  if (error instanceof TeamNotFoundError) return errorResponse("TEAM_NOT_FOUND", error.message, 404);
  if (error instanceof TeamHasDependenciesError) return errorResponse("TEAM_HAS_DEPENDENCIES", error.message, 409, { registeredPlayers: [String(error.playerCount)], matches: [String(error.matchCount)] });
  if (error instanceof TeamTransitionError) return errorResponse("INVALID_TEAM_OPERATION", error.message, 409);
  if (error instanceof PlayerDirectoryUnavailableError) return errorResponse("PLAYER_DIRECTORY_UNAVAILABLE", "Player Management is not available yet. Squad assignments are temporarily unavailable.", 503);
  if (error instanceof InvalidTeamLogoError) return errorResponse("INVALID_LOGO", error.message, 400);
  if (error instanceof DuplicatePlayerCodeError) return errorResponse("DUPLICATE_PLAYER_CODE", error.message, 409);
  if (error instanceof PlayerNotFoundError) return errorResponse("PLAYER_NOT_FOUND", error.message, 404);
  if (error instanceof PlayerMembershipNotFoundError) return errorResponse("PLAYER_MEMBERSHIP_NOT_FOUND", error.message, 404);
  if (error instanceof PlayerHasDependenciesError) return errorResponse("PLAYER_HAS_DEPENDENCIES", error.message, 409, { memberships: [String(error.membershipCount)], matches: [String(error.matchCount)] });
  if (error instanceof DuplicatePlayerMembershipError) return errorResponse("DUPLICATE_PLAYER_MEMBERSHIP", error.message, 409);
  if (error instanceof DuplicateJerseyNumberError) return errorResponse("DUPLICATE_JERSEY_NUMBER", error.message, 409);
  if (error instanceof PlayerTransferRequiredError) return errorResponse("PLAYER_TRANSFER_REQUIRED", error.message, 409);
  if (error instanceof PlayerTransitionError) return errorResponse("INVALID_PLAYER_OPERATION", error.message, 409);
  if (error instanceof InvalidPlayerImageError) return errorResponse("INVALID_PLAYER_IMAGE", error.message, 400);
  if (error instanceof ImageStorageUnavailableError) return errorResponse("IMAGE_STORAGE_UNAVAILABLE", "Profile image uploads are not configured for this environment.", 503);
  if (error instanceof UserStoreUnavailableError || error instanceof AuthenticationConfigurationError) {
    return errorResponse("SERVICE_NOT_CONFIGURED", "Application data storage is not configured on this server.", 503);
  }

  if (process.env.NODE_ENV === "development") console.error("Admin user management request failed.");
  return errorResponse("INTERNAL_ERROR", "The request could not be completed. Please try again.", 500);
}
