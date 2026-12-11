import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, successResponse } from "@/server/http/apiResponse";
import { InvalidPlayerImageError, savePlayerImage } from "@/server/services/playerImageStorage";
import { ImageStorageUnavailableError } from "@/server/services/imageStorage";
export async function POST(request: Request) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  if (Number(request.headers.get("content-length") ?? 0) > 2 * 1024 * 1024 + 64 * 1024) return errorResponse("PLAYER_IMAGE_TOO_LARGE", "Choose an image smaller than 2 MB.", 413);
  try { const form = await request.formData(); const file = form.get("file"); if (!(file instanceof File)) return errorResponse("INVALID_PLAYER_IMAGE", "Choose a player image to upload.", 400); return successResponse(await savePlayerImage(file), 201, "Player image uploaded."); }
  catch (error) { if (error instanceof InvalidPlayerImageError) return errorResponse("INVALID_PLAYER_IMAGE", error.message, 400); if (error instanceof ImageStorageUnavailableError) return errorResponse("IMAGE_STORAGE_UNAVAILABLE", "Profile image uploads are not configured for this environment.", 503); return errorResponse("PLAYER_IMAGE_UPLOAD_FAILED", "The player image could not be stored on this server.", 503); }
}
