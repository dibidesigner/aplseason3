import { getCurrentAdminUser } from "@/server/auth/adminSession";
import { errorResponse, handleApiError, successResponse } from "@/server/http/apiResponse";

export async function GET() {
  try {
    const user = await getCurrentAdminUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Sign in to continue.", 401);
    return successResponse({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
