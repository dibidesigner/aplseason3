import { createAdminSessionToken, ADMIN_SESSION_COOKIE_NAME, getAdminSessionCookieOptions } from "@/server/auth/adminSession";
import { errorResponse, handleApiError, readJsonBody, successResponse } from "@/server/http/apiResponse";
import { authenticateAdminUser } from "@/server/services/userService";
import { validateAdminLoginRequest } from "@/server/validators/userValidator";

export async function POST(request: Request) {
  try {
    const { identifier, password } = validateAdminLoginRequest(await readJsonBody(request));
    const user = await authenticateAdminUser(identifier, password);

    if (!user) {
      return errorResponse("INVALID_CREDENTIALS", "The username/email or password is incorrect, or the account is inactive.", 401);
    }

    const session = await createAdminSessionToken(user);
    const response = successResponse({ user }, 200, "Signed in successfully.");
    response.cookies.set(ADMIN_SESSION_COOKIE_NAME, session.token, getAdminSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
