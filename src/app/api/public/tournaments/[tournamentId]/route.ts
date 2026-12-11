import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicTournamentById } from "@/server/services/tournamentService";

export async function GET(_request: Request, { params }: { params: Promise<{ tournamentId: string }> }) {
  try {
    const { tournamentId } = await params;
    const tournament = await getPublicTournamentById(tournamentId);
    if (!tournament) return errorResponse("TOURNAMENT_NOT_FOUND", "Tournament was not found.", 404);
    return successResponse(tournament);
  } catch (error) { return handleApiError(error); }
}
