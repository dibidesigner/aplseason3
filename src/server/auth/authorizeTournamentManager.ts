import "server-only";

import { authorizeAdmin } from "@/server/auth/authorizeAdmin";

export async function authorizeTournamentRead() {
  return authorizeAdmin();
}

export async function authorizeTournamentWrite() {
  const authorization = await authorizeAdmin();
  if (!authorization.authorized) return authorization;
  if (authorization.user.role !== "SUPER_ADMIN") {
    return { authorized: false as const, status: 403 as const, code: "FORBIDDEN", message: "SUPER_ADMIN access is required to modify tournaments." };
  }
  return authorization;
}
