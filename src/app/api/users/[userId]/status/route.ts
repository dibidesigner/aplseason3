import { authorizeSuperAdmin } from "@/server/auth/authorizeSuperAdmin";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { changeUserStatus } from "@/server/services/userService";
import { validateUserStatusRequest } from "@/server/validators/userValidator";

interface UserStatusRouteContext {
  params: Promise<{ userId: string }>;
}

export async function PATCH(request: Request, { params }: UserStatusRouteContext) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const { userId } = await params;
    const { status } = validateUserStatusRequest(await readJsonBody(request));
    const user = await changeUserStatus(userId, status, authorization.user);
    return successResponse(user, 200, `Admin user ${status === "ACTIVE" ? "activated" : "deactivated"} successfully.`);
  } catch (error) {
    return handleApiError(error);
  }
}
