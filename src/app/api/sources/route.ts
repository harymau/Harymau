import { handler, ok } from "@/lib/security/http";
import { listSources } from "@/lib/data/reports";

export const GET = handler(async (req: Request) => {
  const limit = Math.min(200, Number(new URL(req.url).searchParams.get("limit") ?? 100));
  return ok(await listSources(limit));
});
