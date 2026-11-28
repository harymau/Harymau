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

export const runtime = "nodejs";

const body = z.object({
  format: z.enum(Object.keys(SHARE_FORMATS) as [ShareFormat, ...ShareFormat[]]).default("story"),
  showBirthData: z.boolean().default(false),
  profileId: z.string().min(1).max(64).optional(),
  input: z.unknown().optional(),
});

/**
 * Generates a shareable PNG. POST keeps birth data out of URLs and logs.
 * Birth date/time/place are printed only when the user opts in.
 */
export async function POST(req: Request) {
  try {
    rateLimit(`share:${clientKey(req)}`, 30, 60_000);
    const b = body.parse(await req.json());
    let form: BirthProfileForm;
    let options = {};
    if (b.profileId) {
      const { ws, profile } = await loadProfile(b.profileId); // RLS-scoped in live mode
      if (!profile) throw new ApiError(404, "not_found", "Profile not found");
      form = profile.form;
      if (ws.mode === "live") options = await userCalcOptions();
    } else if (b.input) form = birthProfileSchema.parse(b.input);
    else throw new ApiError(422, "validation_error", "profileId or input is required");

    const run = calculateAll(toBirthInput(form), options);
    const birthLine = b.showBirthData
      ? [
          new Date(form.date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
          form.timeAccuracy === "unknown" ? null : form.time,
          form.city || form.formattedAddress?.split(",")[0],
        ].filter(Boolean).join(" · ")
      : null;
    return renderShareCard(run, { format: b.format, name: form.preferredName || form.fullName.split(" ")[0], birthLine, siteUrl: env.appUrl });
  } catch (e) {
    return fail(e);
  }
}
