import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { deletePlayer, getPlayerById, updatePlayer } from "@/server/services/playerService";
import { validateUpdatePlayerRequest } from "@/server/validators/playerValidator";
type Context = { params: Promise<{ playerId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const auth = await authorizeTournamentRead(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { return successResponse(await getPlayerById((await params).playerId)); } catch (error) { return handleApiError(error); }
}
export async function PUT(request: Request, { params }: Context) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { return successResponse(await updatePlayer((await params).playerId, validateUpdatePlayerRequest(await readJsonBody(request)), auth.user), 200, "Player updated successfully."); } catch (error) { return handleApiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { const playerId = (await params).playerId; await deletePlayer(playerId, auth.user); return successResponse({ playerId }, 200, "Player deleted successfully."); } catch (error) { return handleApiError(error); }
}
