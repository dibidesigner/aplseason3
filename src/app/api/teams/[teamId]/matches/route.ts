import { authorizeTournamentRead } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, successResponse } from "@/server/http/apiResponse";
import { getTeamById } from "@/server/services/teamService";
export async function GET(_request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { await getTeamById((await params).teamId); return successResponse({ available: false, matches: [], message: "Match Management is not implemented yet." }); } catch (error) { if (error instanceof Error && error.name === "TeamNotFoundError") return errorResponse("TEAM_NOT_FOUND", "Team not found.", 404); return errorResponse("SERVICE_UNAVAILABLE", "Match data is not available.", 503); }
}
