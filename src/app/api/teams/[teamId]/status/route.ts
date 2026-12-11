import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { changeTeamStatus } from "@/server/services/teamService";
import { validateTeamStatusRequest } from "@/server/validators/teamValidator";
export async function PATCH(request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { teamId } = await params; const { teamStatus } = validateTeamStatusRequest(await readJsonBody(request)); return successResponse(await changeTeamStatus(teamId, teamStatus, authorization.user)); } catch (error) { return handleApiError(error); }
}
