"use server";
import { headers } from "next/headers";
import { birthProfileSchema, toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { rateLimit } from "@/lib/security/rate-limit";

/** Anonymous instant calculation. Nothing is stored. */
export async function calculateAction(payload: unknown) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "anon";
  try {
    rateLimit(`calc-action:${ip}`, 20, 60_000);
    const form = birthProfileSchema.parse(payload);
    const run = calculateAll(toBirthInput(form));
    return { ok: true as const, run: JSON.parse(JSON.stringify(run)) as typeof run, title: form.preferredName || form.fullName };
  } catch (e) {
    const msg = e instanceof Error && "issues" in e ? (e as unknown as { issues: { message: string }[] }).issues.map((i) => i.message).join("; ") : (e as Error).message;
    return { ok: false as const, error: msg };
  }
}
