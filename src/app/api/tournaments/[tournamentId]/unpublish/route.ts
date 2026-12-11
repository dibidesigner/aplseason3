import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { unpublishTournament } from "@/server/services/tournamentService";

export async function POST(_request: Request, { params }: { params: Promise<{ tournamentId: string }> }) {
  const authorization = await authorizeTournamentWrite();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { tournamentId } = await params; return successResponse(await unpublishTournament(tournamentId, authorization.user), 200, "Tournament unpublished successfully."); }
  catch (error) { return handleApiError(error); }
}
