import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_LOCATIONS = {
  teamLogo: { directory: join(process.cwd(), ".local-data", "team-logos"), publicPath: "/api/teams/logo" },
  playerProfile: { directory: join(process.cwd(), ".local-data", "player-images"), publicPath: "/api/players/images" },
} as const;
const FORMATS = {
  "image/png": { extension: "png", contentType: "image/png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/jpeg": { extension: "jpg", contentType: "image/jpeg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/webp": { extension: "webp", contentType: "image/webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" },
} as const;
export type ImageStorageKind = keyof typeof IMAGE_LOCATIONS;
export class InvalidImageUploadError extends Error { constructor(message: string) { super(message); this.name = "InvalidImageUploadError"; } }
export class ImageStorageUnavailableError extends Error { constructor() { super("Local image uploads are available only in development."); this.name = "ImageStorageUnavailableError"; } }

export async function saveUploadedImage(file: File, kind: ImageStorageKind): Promise<{ imageUrl: string }> {
  if (process.env.NODE_ENV === "production") throw new ImageStorageUnavailableError();
  if (!file.size || file.size > MAX_IMAGE_BYTES) throw new InvalidImageUploadError("Choose an image smaller than 2 MB.");
  const format = FORMATS[file.type as keyof typeof FORMATS];
  if (!format) throw new InvalidImageUploadError("Use a PNG, JPEG, or WebP image.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!format.signature(bytes)) throw new InvalidImageUploadError("The uploaded file does not match its image format.");
  const filename = `${randomUUID()}.${format.extension}`;
  const directory = IMAGE_LOCATIONS[kind].directory;
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, filename), bytes, { flag: "wx", mode: 0o600 });
  return { imageUrl: `${IMAGE_LOCATIONS[kind].publicPath}/${filename}` };
}

export async function readStoredImage(filename: string, kind: ImageStorageKind) {
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(filename)) return null;
  const directory = IMAGE_LOCATIONS[kind].directory;
  const filePath = resolve(directory, filename);
  const pathFromDirectory = relative(resolve(directory), filePath);
  if (isAbsolute(pathFromDirectory) || pathFromDirectory.startsWith("..")) return null;
  try {
    const bytes = await readFile(filePath);
    const contentType = filename.endsWith(".png") ? "image/png" : filename.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return { bytes, contentType };
  } catch { return null; }
}
