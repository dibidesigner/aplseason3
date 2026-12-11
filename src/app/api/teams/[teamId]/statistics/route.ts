import { authorizeTournamentRead } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, successResponse } from "@/server/http/apiResponse";
import { getTeamById } from "@/server/services/teamService";
export async function GET(_request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { await getTeamById((await params).teamId); return successResponse({ available: false, statistics: null, message: "Match statistics are not available until Match Management is implemented." }); } catch (error) { if (error instanceof Error && error.name === "TeamNotFoundError") return errorResponse("TEAM_NOT_FOUND", "Team not found.", 404); return errorResponse("SERVICE_UNAVAILABLE", "Team statistics are not available.", 503); }
}
