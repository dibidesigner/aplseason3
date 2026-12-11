import { handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicPlayers } from "@/server/services/playerService";
export async function GET() { try { return successResponse(await getPublicPlayers()); } catch (error) { return handleApiError(error); } }
