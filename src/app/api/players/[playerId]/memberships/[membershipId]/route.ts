import { authorizeTournamentWrite } from "@/server/auth/authorizeTournamentManager";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { removePlayerFromTeam, updatePlayerMembership } from "@/server/services/playerService";
import { getPlayerMemberships } from "@/server/services/playerService";
import { validateUpdatePlayerMembershipRequest } from "@/server/validators/playerValidator";
import { PlayerMembershipNotFoundError } from "@/server/errors/playerErrors";
type Context = { params: Promise<{ playerId: string; membershipId: string }> };
export async function PUT(request: Request, { params }: Context) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { const { playerId, membershipId } = await params; const input = validateUpdatePlayerMembershipRequest(await readJsonBody(request)); const membership = await findMembership(playerId, membershipId); await updatePlayerMembership(membership.teamId, membershipId, input, auth.user); return successResponse((await getPlayerMemberships(playerId)).find((item) => item.id === membershipId)); } catch (error) { return handleApiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  const auth = await authorizeTournamentWrite(); if (!auth.authorized) return errorResponse(auth.code, auth.message, auth.status);
  try { const { playerId, membershipId } = await params; const membership = await findMembership(playerId, membershipId); await removePlayerFromTeam(membership.teamId, membershipId, auth.user); return successResponse((await getPlayerMemberships(playerId)).find((item) => item.id === membershipId), 200, "Player released from team; membership history is preserved."); } catch (error) { return handleApiError(error); }
}

async function findMembership(playerId: string, membershipId: string) {
  const membership = (await getPlayerMemberships(playerId)).find((entry) => entry.id === membershipId);
  if (!membership || membership.playerId !== playerId) throw new PlayerMembershipNotFoundError();
  return membership;
}
