import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, successResponse } from "@/server/http/apiResponse";
import { InvalidTeamLogoError, saveTeamLogo } from "@/server/services/teamLogoStorage";

export async function POST(request: Request) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2 * 1024 * 1024 + 64 * 1024) return errorResponse("LOGO_TOO_LARGE", "Choose an image smaller than 2 MB.", 413);
  try {
    const formData = await request.formData(); const file = formData.get("file");
    if (!(file instanceof File)) return errorResponse("INVALID_LOGO", "Choose an image to upload.", 400);
    return successResponse(await saveTeamLogo(file), 201, "Team logo uploaded.");
  } catch (error) {
    if (error instanceof InvalidTeamLogoError) return errorResponse("INVALID_LOGO", error.message, 400);
    return errorResponse("LOGO_UPLOAD_FAILED", "The team logo could not be stored on this server.", 503);
  }
}
