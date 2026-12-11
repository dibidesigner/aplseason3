import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicPlayerById } from "@/server/services/playerService";
export async function GET(_request: Request, { params }: { params: Promise<{ playerId: string }> }) {
  try { const player = await getPublicPlayerById((await params).playerId); return player ? successResponse(player) : errorResponse("PLAYER_NOT_FOUND", "Player was not found.", 404); } catch (error) { return handleApiError(error); }
}
