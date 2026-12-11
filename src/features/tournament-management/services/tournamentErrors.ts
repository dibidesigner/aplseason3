export function getTournamentErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const responseData = error.data;
    if (typeof responseData === "object" && responseData !== null && "error" in responseData) {
      const apiError = responseData.error;
      if (typeof apiError === "object" && apiError !== null && "message" in apiError && typeof apiError.message === "string") return apiError.message;
    }
  }
  if (error instanceof Error) return error.message;
  return "The tournament request could not be completed.";
}
