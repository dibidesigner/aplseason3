import "server-only";

/** Match Management has not been implemented; this adapter is the replacement seam. */
export function getTeamDependencyCounts(_teamId: string) {
  void _teamId;
  return { matches: 0 };
}
