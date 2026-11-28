import { handler, ok } from "@/lib/security/http";
import { createProfile, listProfiles } from "@/lib/data/profiles";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";

export const GET = handler(async () => ok(await listProfiles()));
export const POST = handler(async (req: Request) => {
  rateLimit(`profiles:${clientKey(req)}`, 20, 60_000);
  return ok(await createProfile(await req.json()), 201);
});
