import { authorizeTournamentRead } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { validateAvailablePlayersQuery } from "@/server/validators/teamValidator";
import { getAvailablePlayersForTeam } from "@/server/services/teamService";
export async function GET(request: Request) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const query = validateAvailablePlayersQuery(new URL(request.url).searchParams); return successResponse(await getAvailablePlayersForTeam(query.tournamentId, query.search, query.role)); } catch (error) { return handleApiError(error); }
}
