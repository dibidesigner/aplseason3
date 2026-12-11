export class TournamentNotFoundError extends Error {
  constructor() { super("Tournament was not found."); this.name = "TournamentNotFoundError"; }
}

export class DuplicateTournamentCodeError extends Error {
  constructor() { super("Tournament code is already in use."); this.name = "DuplicateTournamentCodeError"; }
}

export class TournamentTransitionError extends Error {
  constructor(message: string) { super(message); this.name = "TournamentTransitionError"; }
}

export class TournamentHasDependenciesError extends Error {
  constructor() { super("This tournament has teams or matches and cannot be deleted. Archive it to preserve its history."); this.name = "TournamentHasDependenciesError"; }
}
