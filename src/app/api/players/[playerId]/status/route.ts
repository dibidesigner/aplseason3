import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { changePlayerStatus } from "@/server/services/playerService";
import { validatePlayerStatusRequest } from "@/server/validators/playerValidator";
export async function PATCH(request: Request, { params }: { params: Promise<{ playerId: string }> }) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { const { playerId } = await params; const { playerStatus } = validatePlayerStatusRequest(await readJsonBody(request)); return successResponse(await changePlayerStatus(playerId, playerStatus, auth.user)); } catch (error) { return handleApiError(error); }
}
