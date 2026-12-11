import { readTeamLogo } from "@/server/services/teamLogoStorage";
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const file = await readTeamLogo((await params).filename);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), { headers: { "Content-Type": file.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
