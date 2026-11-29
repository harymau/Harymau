"use server";
import { headers } from "next/headers";
import { getLang } from "@/i18n/server";
import { birthProfileSchema, toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { rateLimit } from "@/lib/security/rate-limit";
import { localizeMessage } from "@/lib/security/http";

/** Anonymous instant calculation. Nothing is stored. */
export async function calculateAction(payload: unknown) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const lang = await getLang();
  try {
    rateLimit(`calc-action:${ip}`, 20, 60_000);
    const form = birthProfileSchema.parse(payload);
    const run = calculateAll(toBirthInput(form), { lang });
    return { ok: true as const, run: JSON.parse(JSON.stringify(run)) as typeof run, title: form.preferredName || form.fullName };
  } catch (e) {
    const msg = e instanceof Error && "issues" in e ? (e as unknown as { issues: { message: string }[] }).issues.map((i) => localizeMessage(i.message, lang === "en")).join("; ") : localizeMessage((e as Error).message, lang === "en");
    return { ok: false as const, error: msg };
  }
}
