export class PlayerNotFoundError extends Error { constructor() { super("Player not found."); this.name = "PlayerNotFoundError"; } }
export class DuplicatePlayerCodeError extends Error { constructor() { super("A player with this code already exists."); this.name = "DuplicatePlayerCodeError"; } }
export class PlayerHasDependenciesError extends Error { constructor(public membershipCount: number, public matchCount: number) { super("This player has team or match history and cannot be deleted."); this.name = "PlayerHasDependenciesError"; } }
export class PlayerTransitionError extends Error { constructor(message: string) { super(message); this.name = "PlayerTransitionError"; } }
export class DuplicatePlayerMembershipError extends Error { constructor() { super("This player is already registered on the selected team for this tournament."); this.name = "DuplicatePlayerMembershipError"; } }
export class PlayerTransferRequiredError extends Error { constructor(public currentTeamName: string) { super(`This player is already assigned to ${currentTeamName}. Confirm an authorized transfer to continue.`); this.name = "PlayerTransferRequiredError"; } }
export class DuplicateJerseyNumberError extends Error { constructor() { super("This jersey number is already in use by an active player on this team."); this.name = "DuplicateJerseyNumberError"; } }
export class PlayerMembershipNotFoundError extends Error { constructor() { super("Player membership not found."); this.name = "PlayerMembershipNotFoundError"; } }
