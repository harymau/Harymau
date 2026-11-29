import { handler, ok, ApiError } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { searchPlaces } from "@/services/geocoding";

export const GET = handler(async (req: Request) => {
  rateLimit(`geo:${clientKey(req)}`, 60, 60_000);
  const u = new URL(req.url);
  const q = u.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) throw new ApiError(422, "validation_error", "Kata kunci terlalu pendek");
  return ok(await searchPlaces(q.slice(0, 120), u.searchParams.get("session") ?? undefined));
});
