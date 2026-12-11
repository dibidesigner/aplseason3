import "server-only";

import { InvalidImageUploadError, readStoredImage, saveUploadedImage } from "@/server/services/imageStorage";

export class InvalidTeamLogoError extends Error { constructor(message: string) { super(message); this.name = "InvalidTeamLogoError"; } }

export async function saveTeamLogo(file: File): Promise<{ logoUrl: string }> {
  try { const result = await saveUploadedImage(file, "teamLogo"); return { logoUrl: result.imageUrl }; }
  catch (error) { if (error instanceof InvalidImageUploadError) throw new InvalidTeamLogoError(error.message); throw error; }
}

export async function readTeamLogo(filename: string) {
  return readStoredImage(filename, "teamLogo");
}
