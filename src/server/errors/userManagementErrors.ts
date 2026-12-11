export type DuplicateUserField = "email" | "username";

export class DuplicateUserError extends Error {
  constructor(readonly field: DuplicateUserField) {
    super(`A user with this ${field} already exists.`);
    this.name = "DuplicateUserError";
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("The requested user was not found.");
    this.name = "UserNotFoundError";
  }
}

export class LastActiveSuperAdminError extends Error {
  constructor() {
    super("At least one active SUPER_ADMIN account must remain.");
    this.name = "LastActiveSuperAdminError";
  }
}

export class SelfManagementNotAllowedError extends Error {
  constructor(action: string) {
    super(`You cannot ${action} your own account.`);
    this.name = "SelfManagementNotAllowedError";
  }
}
