import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { createPlayer, getAllPlayers } from "@/server/services/playerService";
import { validateCreatePlayerRequest, validatePlayerListQuery } from "@/server/validators/playerValidator";
export async function GET(request: Request) {
  const auth = await authorizeTournamentRead(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { return successResponse(await getAllPlayers(validatePlayerListQuery(new URL(request.url).searchParams))); } catch (error) { return handleApiError(error); }
}
export async function POST(request: Request) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { return successResponse(await createPlayer(validateCreatePlayerRequest(await readJsonBody(request)), auth.user), 201, "Player created successfully."); } catch (error) { return handleApiError(error); }
}
