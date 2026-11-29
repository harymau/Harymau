import { z } from "zod";
import { getLang } from "@/i18n/server";
import { handler, ok } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { birthProfileSchema, toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { getOrCreateRun, getProfile, userCalcOptions } from "@/lib/data/profiles";

const body = z.union([
  z.object({ profileId: z.string().uuid(), targetYear: z.number().int().min(1800).max(2200).optional() }),
  z.object({ input: z.unknown(), targetYear: z.number().int().min(1800).max(2200).optional() }),
]);

/** With profileId: stored, cached run. With input: anonymous instant calculation (not persisted). */
export const POST = handler(async (req: Request) => {
  rateLimit(`calc:${clientKey(req)}`, 30, 60_000);
  const b = body.parse(await req.json());
  if ("profileId" in b) {
    const profile = await getProfile(b.profileId);
    const { runId, run, reused } = await getOrCreateRun(profile, { ...(await userCalcOptions()), ...(b.targetYear ? { targetYear: b.targetYear } : {}) });
    return ok({ runId, reused, run });
  }
  const form = birthProfileSchema.parse(b.input);
  return ok({ runId: null, reused: false, run: calculateAll(toBirthInput(form), { ...(b.targetYear ? { targetYear: b.targetYear } : {}), lang: await getLang() }) });
});
