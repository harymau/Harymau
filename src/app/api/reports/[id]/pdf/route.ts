import { handler } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { reportPdf } from "@/lib/data/reports";

export const runtime = "nodejs";
export const maxDuration = 60;

export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  rateLimit(`pdf:${clientKey(req)}`, 10, 60_000);
  const mode = new URL(req.url).searchParams.get("mode") === "licensed" ? "licensed" : "preview";
  const { buffer, filename } = await reportPdf((await params).id, mode);
  return new Response(new Uint8Array(buffer), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "private, no-store" },
  });
});
