import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

let temporaryDirectory: string;
describe("temporary team logo storage", () => {
  beforeEach(async () => { temporaryDirectory = await mkdtemp(join(tmpdir(), "apl-team-logos-")); vi.spyOn(process, "cwd").mockReturnValue(temporaryDirectory); vi.stubEnv("NODE_ENV", "test"); vi.resetModules(); });
  afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await rm(temporaryDirectory, { recursive: true, force: true }); });

  it("stores validated images outside team data and returns UUID-backed image paths", async () => {
    const storage = await import("./teamLogoStorage");
    const png = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1])], "badge.png", { type: "image/png" });
    const firstUpload = await storage.saveTeamLogo(png);
    expect(firstUpload.logoUrl).toMatch(/^\/api\/teams\/logo\/[0-9a-f-]{36}\.png$/);
    const firstFile = await storage.readTeamLogo(firstUpload.logoUrl.split("/").at(-1)!);
    expect(firstFile?.contentType).toBe("image/png");
    expect(firstFile?.bytes[0]).toBe(137);

    const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 1])], "replacement.jpg", { type: "image/jpeg" });
    const replacement = await storage.saveTeamLogo(jpeg);
    expect(replacement.logoUrl).not.toBe(firstUpload.logoUrl);
    expect((await storage.readTeamLogo(replacement.logoUrl.split("/").at(-1)!))?.contentType).toBe("image/jpeg");
    expect(await storage.readTeamLogo("../../store.json")).toBeNull();
  });

  it("rejects unsupported content, MIME/signature mismatches, and oversized files", async () => {
    const storage = await import("./teamLogoStorage");
    await expect(storage.saveTeamLogo(new File(["not an image"], "notes.txt", { type: "text/plain" }))).rejects.toThrow("Use a PNG, JPEG, or WebP image");
    await expect(storage.saveTeamLogo(new File(["not png"], "badge.png", { type: "image/png" }))).rejects.toThrow("does not match its image format");
    await expect(storage.saveTeamLogo(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }))).rejects.toThrow("smaller than 2 MB");
  });
});
