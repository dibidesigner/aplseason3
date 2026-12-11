import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { deleteTournament, getTournamentById, updateTournament } from "@/server/services/tournamentService";
import { validateUpdateTournamentRequest } from "@/server/validators/tournamentValidator";

type RouteContext = { params: Promise<{ tournamentId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeTournamentRead();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try { const { tournamentId } = await params; return successResponse(await getTournamentById(tournamentId)); }
  catch (error) { return handleApiError(error); }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const authorization = await authorizeTournamentWrite();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try {
    const { tournamentId } = await params;
    const input = validateUpdateTournamentRequest(await readJsonBody(request));
    return successResponse(await updateTournament(tournamentId, input, authorization.user), 200, "Tournament updated successfully.");
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authorization = await authorizeTournamentWrite();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);
  try {
    const { tournamentId } = await params;
    await deleteTournament(tournamentId, authorization.user);
    return successResponse({ tournamentId }, 200, "Tournament deleted successfully.");
  } catch (error) { return handleApiError(error); }
}
