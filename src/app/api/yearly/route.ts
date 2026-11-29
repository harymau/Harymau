import { handler, ok, ApiError } from "@/lib/security/http";
import { getLang } from "@/i18n/server";
import { getProfile, userCalcOptions } from "@/lib/data/profiles";
import { toBirthInput } from "@/lib/validation/birth";
import { yearlyAnalysis } from "@/modules/yearly";

export const GET = handler(async (req: Request) => {
  const u = new URL(req.url);
  const id = u.searchParams.get("profileId");
  const year = Number(u.searchParams.get("year"));
  if (!id || !Number.isInteger(year) || year < 1800 || year > 2200) throw new ApiError(422, "validation_error", "profileId and year (1800–2200) required");
  const p = await getProfile(id);
  return ok(yearlyAnalysis(toBirthInput(p.form), year, { ...(await userCalcOptions()), lang: await getLang() }));
});
