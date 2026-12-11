import { authorizeSuperAdmin } from "@/server/auth/authorizeSuperAdmin";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { resetUserPassword } from "@/server/services/userService";
import { validateResetPasswordRequest } from "@/server/validators/userValidator";

interface ResetPasswordRouteContext {
  params: Promise<{ userId: string }>;
}

export async function POST(request: Request, { params }: ResetPasswordRouteContext) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const { userId } = await params;
    const { newPassword } = validateResetPasswordRequest(await readJsonBody(request));
    await resetUserPassword(userId, newPassword, authorization.user);
    return successResponse({ userId }, 200, "Password reset successfully. Existing sessions were signed out.");
  } catch (error) {
    return handleApiError(error);
  }
}
