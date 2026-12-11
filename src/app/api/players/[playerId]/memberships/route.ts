import { authorizeTournamentRead, authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { assignPlayerToTeam, getPlayerMemberships } from "@/server/services/playerService";
import { validateCreatePlayerMembershipRequest } from "@/server/validators/playerValidator";
export async function GET(_request: Request, { params }: { params: Promise<{ playerId: string }> }) {
  const auth = await authorizeTournamentRead(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { return successResponse(await getPlayerMemberships((await params).playerId)); } catch (error) { return handleApiError(error); }
}
export async function POST(request: Request, { params }: { params: Promise<{ playerId: string }> }) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try {
    const playerId = (await params).playerId; const input = validateCreatePlayerMembershipRequest(await readJsonBody(request));
    const membership = await assignPlayerToTeam(input.teamId, { ...input, playerId }, auth.user);
    const view = (await getPlayerMemberships(playerId)).find((item) => item.id === membership.id);
    return successResponse(view, 201, input.transferFromTeamId ? "Player transferred successfully." : "Player assigned successfully.");
  } catch (error) { return handleApiError(error); }
}
