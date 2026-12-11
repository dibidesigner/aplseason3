import { readPlayerImage } from "@/server/services/playerImageStorage";
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const image = await readPlayerImage((await params).filename); if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image.bytes), { headers: { "Content-Type": image.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
