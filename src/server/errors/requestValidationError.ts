export class RequestValidationError extends Error {
  constructor(readonly fieldErrors: Record<string, string[]>) {
    super("One or more request fields are invalid.");
    this.name = "RequestValidationError";
  }
}
