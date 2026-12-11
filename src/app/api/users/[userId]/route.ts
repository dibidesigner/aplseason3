import { authorizeSuperAdmin } from "@/server/auth/authorizeSuperAdmin";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { deleteUser, getUserById, updateUser } from "@/server/services/userService";
import { validateUpdateUserRequest } from "@/server/validators/userValidator";

interface UserRouteContext {
  params: Promise<{ userId: string }>;
}

export async function GET(_request: Request, { params }: UserRouteContext) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const { userId } = await params;
    return successResponse(await getUserById(userId));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, { params }: UserRouteContext) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const { userId } = await params;
    const update = validateUpdateUserRequest(await readJsonBody(request));
    return successResponse(await updateUser(userId, update, authorization.user), 200, "Admin user updated successfully.");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: UserRouteContext) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const { userId } = await params;
    await deleteUser(userId, authorization.user);
    return successResponse({ userId }, 200, "Admin user deleted successfully.");
  } catch (error) {
    return handleApiError(error);
  }
}
