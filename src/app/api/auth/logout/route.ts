import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE_NAME, getAdminSessionCookieOptions, revokeCurrentAdminSession } from "@/server/auth/adminSession";

export async function POST(request: Request) {
  try {
    await revokeCurrentAdminSession();
  } catch {
    // Clear the browser cookie even if the development session store is unavailable.
  }

  const response = NextResponse.redirect(new URL("/admin/login", request.url), 303);
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", { ...getAdminSessionCookieOptions(), maxAge: 0 });
  return response;
}
