import { authorizeTournamentRead } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { getAvailablePlayersForTeam } from "@/server/services/playerService";
import { validateAvailablePlayersQuery } from "@/server/validators/playerValidator";
export async function GET(request: Request) {
  const auth = await authorizeTournamentRead(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { const query = validateAvailablePlayersQuery(new URL(request.url).searchParams); return successResponse(await getAvailablePlayersForTeam(query.tournamentId, query.search, query.role)); } catch (error) { return handleApiError(error); }
}
