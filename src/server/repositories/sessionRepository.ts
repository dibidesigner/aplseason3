import "server-only";

import type { StoredSession } from "@/server/repositories/developmentUserStore";
import { readDevelopmentUserStore, updateDevelopmentUserStore } from "@/server/repositories/developmentUserStore";

export function createSession(session: StoredSession): Promise<StoredSession> {
  return updateDevelopmentUserStore((store) => {
    store.sessions.push(session);
    return session;
  });
}

export function getSessionById(sessionId: string): Promise<StoredSession | null> {
  return readDevelopmentUserStore((store) => store.sessions.find((session) => session.id === sessionId) ?? null);
}

export function revokeSession(sessionId: string): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const session = store.sessions.find((storedSession) => storedSession.id === sessionId);
    if (session && session.revokedAt === null) session.revokedAt = new Date().toISOString();
  });
}

export function revokeSessionsForUser(userId: string): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const revokedAt = new Date().toISOString();
    for (const session of store.sessions) {
      if (session.userId === userId && session.revokedAt === null) session.revokedAt = revokedAt;
    }
  });
}
