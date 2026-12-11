import "server-only";

import { randomUUID } from "node:crypto";
import type { Tournament, TournamentActivityLogEntry } from "@/features/tournament-management/types/tournament.types";
import type { User } from "@/features/user-management/types/user.types";
import { readDevelopmentUserStore } from "@/server/repositories/developmentUserStore";

export function getRecentActivityLog(limit = 100) {
  return readDevelopmentUserStore((store) => store.activityLog.slice(-limit).reverse());
}

export function createTournamentActivityLogEntry(
  actor: Pick<User, "id" | "fullName">,
  tournament: Pick<Tournament, "id" | "tournamentName">,
  action: TournamentActivityLogEntry["action"],
): TournamentActivityLogEntry {
  return { id: randomUUID(), action, tournamentId: tournament.id, tournamentName: tournament.tournamentName, performedById: actor.id, performedByName: actor.fullName, timestamp: new Date().toISOString() };
}

export function getRecentTournamentActivityLog(limit = 100) {
  return readDevelopmentUserStore((store) => store.tournamentActivityLog.slice(-limit).reverse());
}
