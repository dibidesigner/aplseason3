import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicTeamById } from "@/server/services/teamService";
export async function GET(_request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  try { const team = await getPublicTeamById((await params).teamId); return team ? successResponse(team) : errorResponse("TEAM_NOT_FOUND", "Team was not found.", 404); } catch (error) { return handleApiError(error); }
}
