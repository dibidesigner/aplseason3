import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { setTeamLeadership } from "@/server/services/teamService";
import { validateTeamLeadershipRequest } from "@/server/validators/teamValidator";
export async function PATCH(request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { teamId } = await params; const input = validateTeamLeadershipRequest(await readJsonBody(request)); return successResponse(await setTeamLeadership(teamId, input.teamCaptainId, input.teamViceCaptainId, authorization.user)); } catch (error) { return handleApiError(error); }
}
