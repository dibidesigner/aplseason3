import "server-only";
import { InvalidImageUploadError, readStoredImage, saveUploadedImage } from "@/server/services/imageStorage";
export class InvalidPlayerImageError extends Error { constructor(message: string) { super(message); this.name = "InvalidPlayerImageError"; } }
export async function savePlayerImage(file: File) {
  try { const result = await saveUploadedImage(file, "playerProfile"); return { profileImage: result.imageUrl }; }
  catch (error) { if (error instanceof InvalidImageUploadError) throw new InvalidPlayerImageError(error.message); throw error; }
}
export function readPlayerImage(filename: string) { return readStoredImage(filename, "playerProfile"); }
