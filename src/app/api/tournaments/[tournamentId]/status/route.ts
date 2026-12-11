import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { changeTournamentStatus } from "@/server/services/tournamentService";
import { validateTournamentStatusRequest } from "@/server/validators/tournamentValidator";

export async function PATCH(request: Request, { params }: { params: Promise<{ tournamentId: string }> }) {
  const authorization = await authorizeTournamentWrite();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try {
    const { tournamentId } = await params;
    const { tournamentStatus } = validateTournamentStatusRequest(await readJsonBody(request));
    return successResponse(await changeTournamentStatus(tournamentId, tournamentStatus, authorization.user), 200, "Tournament status updated.");
  } catch (error) { return handleApiError(error); }
}
