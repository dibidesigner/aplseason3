import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { createTournament, getAllTournaments } from "@/server/services/tournamentService";
import { validateCreateTournamentRequest, validateTournamentListQuery } from "@/server/validators/tournamentValidator";

export async function GET(request: Request) {
  const authorization = await authorizeTournamentRead();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try {
    const filters = validateTournamentListQuery(new URL(request.url).searchParams);
    return successResponse(await getAllTournaments(filters));
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  const authorization = await authorizeTournamentWrite();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try {
    const input = validateCreateTournamentRequest(await readJsonBody(request));
    return successResponse(await createTournament(input, authorization.user), 201, "Tournament created successfully.");
  } catch (error) { return handleApiError(error); }
}
