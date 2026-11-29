import { handler, ok, ApiError } from "@/lib/security/http";
import { placeDetails } from "@/services/geocoding";

export const GET = handler(async (req: Request) => {
  const u = new URL(req.url);
  const id = u.searchParams.get("placeId");
  if (!id) throw new ApiError(422, "validation_error", "placeId required");
  const d = await placeDetails(id, u.searchParams.get("session") ?? undefined);
  if (!d) throw new ApiError(404, "not_found", "Lokasi tidak ditemukan");
  return ok(d);
});
