import { authorizeTournamentRead } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { calculatePlayerStatistics } from "@/server/services/playerService";
import { validatePlayerStatisticsQuery } from "@/server/validators/playerValidator";
export async function GET(request: Request, { params }: { params: Promise<{ playerId: string }> }) {
  const auth = await authorizeTournamentRead(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { validatePlayerStatisticsQuery(new URL(request.url).searchParams); return successResponse(await calculatePlayerStatistics((await params).playerId)); } catch (error) { return handleApiError(error); }
}
