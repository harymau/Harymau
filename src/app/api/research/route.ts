import { z } from "zod";
import { getLang } from "@/i18n/server";
import { handler, ok } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { getProfile, userCalcOptions } from "@/lib/data/profiles";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { planQueries } from "@/services/research";
import { providerChain } from "@/services/research/providers";
import { listResearchJobs } from "@/lib/data/reports";

/** Returns the research plan for a profile. Searches themselves run inside the report job. */
export const POST = handler(async (req: Request) => {
  rateLimit(`research:${clientKey(req)}`, 10, 60_000);
  const { profileId } = z.object({ profileId: z.string().uuid() }).parse(await req.json());
  const p = await getProfile(profileId);
  const run = calculateAll(toBirthInput(p.form), { ...(await userCalcOptions()), lang: await getLang() });
  return ok({ providers: providerChain().map((x) => x.id), queries: planQueries(run, p.form.preferredLanguage) });
});
export const GET = handler(async () => ok(await listResearchJobs()));
