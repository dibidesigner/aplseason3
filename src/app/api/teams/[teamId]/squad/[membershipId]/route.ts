import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { removeMembership, updateMembership } from "@/server/services/teamService";
import { validateUpdateMembershipRequest } from "@/server/validators/teamValidator";
type Context = { params: Promise<{ teamId: string; membershipId: string }> };
export async function PUT(request: Request, { params }: Context) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { teamId, membershipId } = await params; const input = validateUpdateMembershipRequest(await readJsonBody(request)); return successResponse(await updateMembership(teamId, membershipId, input, authorization.user)); } catch (error) { return handleApiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { teamId, membershipId } = await params; return successResponse(await removeMembership(teamId, membershipId, authorization.user)); } catch (error) { return handleApiError(error); }
}
