import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { createTeam, getAllTeams } from "@/server/services/teamService";
import { validateCreateTeamRequest, validateTeamListQuery } from "@/server/validators/teamValidator";

export async function GET(request: Request) {
  const authorization = await authorizeTournamentRead(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { return successResponse(await getAllTeams(validateTeamListQuery(new URL(request.url).searchParams))); } catch (error) { return handleApiError(error); }
}
export async function POST(request: Request) {
  const authorization = await authorizeTournamentWrite(); if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const input = validateCreateTeamRequest(await readJsonBody(request)); return successResponse(await createTeam(input, authorization.user), 201, "Team created successfully."); } catch (error) { return handleApiError(error); }
}
