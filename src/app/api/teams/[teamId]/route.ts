import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { deleteTeam, getTeamById, updateTeam } from "@/server/services/teamService";
import { validateUpdateTeamRequest } from "@/server/validators/teamValidator";
type Context = { params: Promise<{ teamId: string }> };

export async function GET(_request: Request, { params }: Context) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { return successResponse(await getTeamById((await params).teamId)); } catch (error) { return handleApiError(error); }
}
export async function PUT(request: Request, { params }: Context) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { return successResponse(await updateTeam((await params).teamId, validateUpdateTeamRequest(await readJsonBody(request)), authorization.user), 200, "Team updated successfully."); } catch (error) { return handleApiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const teamId = (await params).teamId; await deleteTeam(teamId, authorization.user); return successResponse({ teamId }, 200, "Team deleted successfully."); } catch (error) { return handleApiError(error); }
}
