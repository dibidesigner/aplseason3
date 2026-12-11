import { handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicTournaments } from "@/server/services/tournamentService";
import { validateTournamentListQuery } from "@/server/validators/tournamentValidator";

export async function GET(request: Request) {
  try {
    const filters = validateTournamentListQuery(new URL(request.url).searchParams);
    return successResponse(await getPublicTournaments(filters));
  } catch (error) { return handleApiError(error); }
}
