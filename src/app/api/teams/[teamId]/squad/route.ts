import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { assignPlayerToTeam, getTeamSquad } from "@/server/services/teamService";
import { validateCreateMembershipRequest } from "@/server/validators/teamValidator";
export async function GET(_request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { return successResponse(await getTeamSquad((await params).teamId)); } catch (error) { return handleApiError(error); }
}
export async function POST(request: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const input = validateCreateMembershipRequest(await readJsonBody(request)); return successResponse(await assignPlayerToTeam((await params).teamId, input, authorization.user), 201); } catch (error) { return handleApiError(error); }
}
