import { handleApiError, successResponse } from "@/server/http/apiResponse";
import { getPublicTeams } from "@/server/services/teamService";
export async function GET() { try { return successResponse(await getPublicTeams()); } catch (error) { return handleApiError(error); } }
