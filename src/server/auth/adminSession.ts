import "server-only";

import jwt, { type JwtPayload } from "jsonwebtoken";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import type { User } from "@/features/user-management/types/user.types";
import { getUserById } from "@/server/repositories/userRepository";
import { createSession, getSessionById, revokeSession } from "@/server/repositories/sessionRepository";

export const ADMIN_SESSION_COOKIE_NAME = "apl_admin_session";
export const ADMIN_SESSION_DURATION_SECONDS = 8 * 60 * 60;
const SESSION_ISSUER = "apl-season-3";

export class AuthenticationConfigurationError extends Error {
  constructor() {
    super("JWT_SECRET must contain at least 32 characters before admin sessions can be used.");
    this.name = "AuthenticationConfigurationError";
  }
}

function getJwtSecret(): string {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) throw new AuthenticationConfigurationError();
  return jwtSecret;
}

function getSessionClaims(token: string): JwtPayload | null {
  try {
    const verifiedPayload = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
    });

    if (typeof verifiedPayload === "string" || typeof verifiedPayload.sub !== "string" || typeof verifiedPayload.sid !== "string") {
      return null;
    }

    return verifiedPayload;
  } catch (error) {
    if (error instanceof AuthenticationConfigurationError) throw error;
    return null;
  }
}

export async function createAdminSessionToken(user: User): Promise<{ token: string; sessionId: string }> {
  const jwtSecret = getJwtSecret();
  const sessionId = randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_DURATION_SECONDS * 1000);

  await createSession({
    id: sessionId,
    userId: user.id,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    revokedAt: null,
  });

  const token = jwt.sign({ sid: sessionId }, jwtSecret, {
    algorithm: "HS256",
    subject: user.id,
    issuer: SESSION_ISSUER,
    expiresIn: ADMIN_SESSION_DURATION_SECONDS,
  });

  return { token, sessionId };
}

export async function getCurrentAdminSession(): Promise<{ user: User; sessionId: string } | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) return null;

  const claims = getSessionClaims(sessionToken);
  if (!claims?.sub || !claims.sid || typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) return null;

  const session = await getSessionById(claims.sid);
  if (!session || session.userId !== claims.sub || session.revokedAt || Date.parse(session.expiresAt) <= Date.now()) return null;

  const user = await getUserById(claims.sub);
  if (!user || user.status !== "ACTIVE") {
    await revokeSession(session.id);
    return null;
  }

  return { user, sessionId: session.id };
}

export async function getCurrentAdminUser(): Promise<User | null> {
  const currentSession = await getCurrentAdminSession();
  return currentSession?.user ?? null;
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const currentSession = await getCurrentAdminSession();
  if (currentSession) await revokeSession(currentSession.sessionId);
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: ADMIN_SESSION_DURATION_SECONDS,
  };
}
