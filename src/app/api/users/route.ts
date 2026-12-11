import { authorizeSuperAdmin } from "@/server/auth/authorizeSuperAdmin";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { createUser, getAllUsers } from "@/server/services/userService";
import { validateCreateUserRequest, validateUserListQuery } from "@/server/validators/userValidator";

export async function GET(request: Request) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const query = validateUserListQuery(new URL(request.url).searchParams);
    const users = await getAllUsers(query);
    return successResponse(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeSuperAdmin();
  if (!authorization.authorized) return errorResponse(authorization.code, authorization.message, authorization.status);

  try {
    const userInput = validateCreateUserRequest(await readJsonBody(request));
    const user = await createUser(userInput, authorization.user);
    return successResponse(user, 201, "Admin user created successfully.");
  } catch (error) {
    return handleApiError(error);
  }
}
