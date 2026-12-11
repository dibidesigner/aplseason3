import "server-only";

import { randomUUID } from "node:crypto";
import type { User } from "@/features/user-management/types/user.types";
import type { Tournament, TournamentFilters, TournamentListResult } from "@/features/tournament-management/types/tournament.types";
import type { ParsedTournamentInput } from "@/features/tournament-management/validations/tournament.validation";
import { DuplicateTournamentCodeError, TournamentHasDependenciesError, TournamentNotFoundError, TournamentTransitionError } from "@/server/errors/tournamentErrors";
import { createTournamentActivityLogEntry } from "@/server/repositories/activityLogRepository";
import { readDevelopmentUserStore, updateDevelopmentUserStore } from "@/server/repositories/developmentUserStore";
import { getTournamentDependencyCounts } from "@/server/repositories/tournamentDependencyRepository";

type StoredTournament = Tournament & { deletedAt: string | null };
export async function getAllTournaments(filters: TournamentFilters): Promise<TournamentListResult> {
  return getTournamentList(filters, false);
}

async function getTournamentList(filters: TournamentFilters, publicOnly: boolean): Promise<TournamentListResult> {
  return readDevelopmentUserStore((store) => {
    const activeTournaments = store.tournaments.filter((tournament) => tournament.deletedAt === null);
    const visibleTournaments = publicOnly
      ? activeTournaments.filter((tournament) => tournament.visibility === "PUBLIC" && tournament.tournamentStatus !== "DRAFT" && tournament.tournamentStatus !== "CANCELLED")
      : activeTournaments;
    const searchTerm = filters.search.toLowerCase();
    const filteredTournaments = visibleTournaments.filter((tournament) =>
      (!searchTerm || `${tournament.tournamentName} ${tournament.tournamentCode} ${tournament.venue} ${tournament.city}`.toLowerCase().includes(searchTerm)) &&
      (filters.status === "ALL" || tournament.tournamentStatus === filters.status) &&
      (filters.season === "ALL" || tournament.seasonNumber === filters.season) &&
      (filters.visibility === "ALL" || tournament.visibility === filters.visibility),
    );
    filteredTournaments.sort((first, second) => {
      const firstValue = first[filters.sortBy];
      const secondValue = second[filters.sortBy];
      const comparison = typeof firstValue === "number" && typeof secondValue === "number"
        ? firstValue - secondValue
        : String(firstValue).localeCompare(String(secondValue), undefined, { sensitivity: "base" });
      return filters.sortOrder === "asc" ? comparison : -comparison;
    });
    const totalTournaments = filteredTournaments.length;
    const pageStart = (filters.page - 1) * filters.pageSize;
    return {
      tournaments: filteredTournaments.slice(pageStart, pageStart + filters.pageSize).map(toPublicTournament),
      pagination: { page: filters.page, pageSize: filters.pageSize, totalTournaments, totalPages: Math.max(1, Math.ceil(totalTournaments / filters.pageSize)) },
      statistics: {
        totalTournaments: visibleTournaments.length,
        activeTournaments: visibleTournaments.filter((tournament) => tournament.tournamentStatus === "ACTIVE").length,
        upcomingTournaments: visibleTournaments.filter((tournament) => tournament.tournamentStatus === "UPCOMING").length,
        completedTournaments: visibleTournaments.filter((tournament) => tournament.tournamentStatus === "COMPLETED").length,
      },
      seasons: [...new Set(visibleTournaments.map((tournament) => tournament.seasonNumber))].sort((a, b) => b - a),
    };
  });
}

export async function getPublicTournaments(filters: TournamentFilters): Promise<TournamentListResult> {
  return getTournamentList({ ...filters, visibility: "PUBLIC" }, true);
}

export async function getTournamentById(tournamentId: string): Promise<Tournament | null> {
  return readDevelopmentUserStore((store) => {
    const tournament = store.tournaments.find((record) => record.id === tournamentId && record.deletedAt === null);
    return tournament ? toPublicTournament(tournament) : null;
  });
}

export async function getPublicTournamentById(tournamentId: string): Promise<Tournament | null> {
  const tournament = await getTournamentById(tournamentId);
  if (!tournament || tournament.visibility !== "PUBLIC" || tournament.tournamentStatus === "DRAFT" || tournament.tournamentStatus === "CANCELLED") return null;
  return tournament;
}

export function checkDuplicateTournamentCode(tournamentCode: string, excludedTournamentId?: string): Promise<boolean> {
  const normalizedCode = tournamentCode.trim().toUpperCase();
  return readDevelopmentUserStore((store) => store.tournaments.some((tournament) =>
    tournament.deletedAt === null && tournament.id !== excludedTournamentId && tournament.tournamentCode === normalizedCode,
  ));
}

export async function createTournament(input: ParsedTournamentInput, actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournamentCode = input.tournamentCode.toUpperCase();
    if (store.tournaments.some((tournament) => tournament.deletedAt === null && tournament.tournamentCode === tournamentCode)) throw new DuplicateTournamentCodeError();
    const now = new Date().toISOString();
    const tournament: StoredTournament = { ...input, tournamentCode, id: randomUUID(), createdBy: actor.id, createdAt: now, updatedAt: now, archivedAt: null, deletedAt: null };
    store.tournaments.push(tournament);
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_CREATED"));
    return toPublicTournament(tournament);
  });
}

export async function updateTournament(tournamentId: string, input: ParsedTournamentInput, actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    if (tournament.archivedAt) throw new TournamentTransitionError("Archived tournaments are read-only.");
    if (store.tournaments.some((record) => record.deletedAt === null && record.id !== tournamentId && record.tournamentCode === input.tournamentCode.toUpperCase())) throw new DuplicateTournamentCodeError();
    const dependencies = getTournamentDependencyCounts(tournamentId, store.teams);
    const identityChanged = tournament.tournamentCode !== input.tournamentCode.toUpperCase() || tournament.seasonNumber !== input.seasonNumber;
    if (identityChanged && (dependencies.teams > 0 || dependencies.matches > 0)) {
      throw new TournamentTransitionError("Tournament identity cannot change while related teams or matches exist.");
    }
    const matchConfigurationChanged = tournament.matchFormat !== input.matchFormat || tournament.totalOvers !== input.totalOvers;
    if (matchConfigurationChanged && dependencies.matches > 0) {
      throw new TournamentTransitionError("Match format and overs cannot change after matches have been created.");
    }
    Object.assign(tournament, input, { tournamentCode: input.tournamentCode.toUpperCase(), updatedAt: new Date().toISOString() });
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_UPDATED"));
    return toPublicTournament(tournament);
  });
}

export async function publishTournament(tournamentId: string, actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    if (tournament.tournamentStatus !== "DRAFT") throw new TournamentTransitionError("Only draft tournaments can be published.");
    const today = new Date().toISOString().slice(0, 10);
    if (tournament.startDate < today) throw new TournamentTransitionError("A tournament with a past start date cannot be published.");
    if (tournament.registrationEndDate < today) throw new TournamentTransitionError("A tournament whose registration period has ended cannot be published.");
    tournament.tournamentStatus = "UPCOMING";
    tournament.visibility = "PUBLIC";
    tournament.updatedAt = new Date().toISOString();
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_PUBLISHED"));
    return toPublicTournament(tournament);
  });
}

export async function unpublishTournament(tournamentId: string, actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    if (tournament.tournamentStatus !== "UPCOMING" || tournament.visibility !== "PUBLIC") throw new TournamentTransitionError("Only upcoming public tournaments can be unpublished.");
    if (tournament.startDate <= new Date().toISOString().slice(0, 10)) throw new TournamentTransitionError("A tournament that has reached its start date cannot be unpublished.");
    tournament.tournamentStatus = "DRAFT";
    tournament.visibility = "PRIVATE";
    tournament.updatedAt = new Date().toISOString();
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_UNPUBLISHED"));
    return toPublicTournament(tournament);
  });
}

export async function changeTournamentStatus(tournamentId: string, status: Tournament["tournamentStatus"], actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    const currentStatus = tournament.tournamentStatus;
    const today = new Date().toISOString().slice(0, 10);
    const allowed = currentStatus === "DRAFT" && status === "CANCELLED"
      || currentStatus === "UPCOMING" && (status === "CANCELLED" || status === "ACTIVE" && tournament.startDate <= today)
      || currentStatus === "ACTIVE" && (status === "CANCELLED" || status === "COMPLETED");
    if (!allowed) throw new TournamentTransitionError(status === "ACTIVE" && currentStatus === "UPCOMING" ? "A tournament cannot become active before its start date." : `Tournament status cannot change from ${currentStatus} to ${status}.`);
    if (status === "COMPLETED" && getTournamentDependencyCounts(tournamentId).unfinishedMatches > 0) throw new TournamentTransitionError("A tournament cannot be completed while matches are unfinished.");
    tournament.tournamentStatus = status;
    tournament.updatedAt = new Date().toISOString();
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_STATUS_CHANGED"));
    return toPublicTournament(tournament);
  });
}

export async function archiveTournament(tournamentId: string, actor: User): Promise<Tournament> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    if (tournament.tournamentStatus !== "COMPLETED") throw new TournamentTransitionError("Only completed tournaments can be archived.");
    if (tournament.archivedAt) throw new TournamentTransitionError("Tournament is already archived.");
    tournament.archivedAt = new Date().toISOString();
    tournament.updatedAt = tournament.archivedAt;
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_ARCHIVED"));
    return toPublicTournament(tournament);
  });
}

export async function deleteTournament(tournamentId: string, actor: User): Promise<void> {
  return updateDevelopmentUserStore((store) => {
    const tournament = requireTournament(store.tournaments, tournamentId);
    if (tournament.tournamentStatus === "ACTIVE" || tournament.tournamentStatus === "COMPLETED") {
      throw new TournamentTransitionError("Active or completed tournaments must be cancelled or archived instead of deleted.");
    }
    const dependencies = getTournamentDependencyCounts(tournamentId, store.teams);
    if (dependencies.teams > 0 || dependencies.matches > 0) throw new TournamentHasDependenciesError();
    tournament.deletedAt = new Date().toISOString();
    tournament.updatedAt = tournament.deletedAt;
    store.tournamentActivityLog.push(createTournamentActivityLogEntry(actor, tournament, "TOURNAMENT_DELETED"));
  });
}

/** Storage contract consumed by services; a Mongoose adapter can implement the same methods later. */
export interface TournamentRepositoryContract {
  getAllTournaments: typeof getAllTournaments;
  getPublicTournaments: typeof getPublicTournaments;
  getTournamentById: typeof getTournamentById;
  getPublicTournamentById: typeof getPublicTournamentById;
  checkDuplicateTournamentCode: typeof checkDuplicateTournamentCode;
  createTournament: typeof createTournament;
  updateTournament: typeof updateTournament;
  deleteTournament: typeof deleteTournament;
  publishTournament: typeof publishTournament;
  unpublishTournament: typeof unpublishTournament;
  changeTournamentStatus: typeof changeTournamentStatus;
  archiveTournament: typeof archiveTournament;
}

export const developmentTournamentRepository: TournamentRepositoryContract = {
  getAllTournaments,
  getPublicTournaments,
  getTournamentById,
  getPublicTournamentById,
  checkDuplicateTournamentCode,
  createTournament,
  updateTournament,
  deleteTournament,
  publishTournament,
  unpublishTournament,
  changeTournamentStatus,
  archiveTournament,
};

function requireTournament(tournaments: StoredTournament[], tournamentId: string): StoredTournament {
  const tournament = tournaments.find((record) => record.id === tournamentId && record.deletedAt === null);
  if (!tournament) throw new TournamentNotFoundError();
  return tournament;
}

function toPublicTournament(tournament: StoredTournament): Tournament {
  const { deletedAt: _deletedAt, ...publicTournament } = tournament;
  void _deletedAt;
  return publicTournament;
}
