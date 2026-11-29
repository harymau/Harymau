import { z } from "zod";
import { ApiError, fail } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { birthProfileSchema, toBirthInput, type BirthProfileForm } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { loadProfile } from "@/lib/data/workspace";
import { userCalcOptions } from "@/lib/data/profiles";
import { renderShareCard } from "@/services/share/card";
import { SHARE_FORMATS, type ShareFormat } from "@/services/share/items";
import { env } from "@/config/env";
import { getT } from "@/i18n/server";

export const runtime = "nodejs";

const body = z.object({
  format: z.enum(Object.keys(SHARE_FORMATS) as [ShareFormat, ...ShareFormat[]]).default("story"),
  showNickname: z.boolean().default(false),
  profileId: z.string().min(1).max(64).optional(),
  input: z.unknown().optional(),
});

/**
 * Generates a privacy-safe character card (PNG). POST keeps birth data out of
 * URLs and logs; the image never contains birth data, signs or the full name.
 */
export async function POST(req: Request) {
  try {
    rateLimit(`share:${clientKey(req)}`, 30, 60_000);
    const { lang, t } = await getT();
    const b = body.parse(await req.json());
    let form: BirthProfileForm;
    let options = {};
    if (b.profileId) {
      const { ws, profile } = await loadProfile(b.profileId); // RLS-scoped in live mode
      if (!profile) throw new ApiError(404, "not_found", t("Profil tidak ditemukan", "Profile not found"));
      form = profile.form;
      if (ws.mode === "live") options = await userCalcOptions();
    } else if (b.input) form = birthProfileSchema.parse(b.input);
    else throw new ApiError(422, "validation_error", t("profileId atau input wajib diisi", "profileId or input is required"));

    const run = calculateAll(toBirthInput(form), { ...options, lang });
    // Privacy: no birth date/time/place, signs or names — only an opt-in nickname.
    return renderShareCard(run, { format: b.format, nickname: b.showNickname ? form.preferredName || form.fullName.split(" ")[0] : null, siteUrl: env.appUrl });
  } catch (e) {
    return fail(e);
  }
}
