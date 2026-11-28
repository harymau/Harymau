import { workspace } from "@/lib/data/workspace";
import { supabaseServer } from "@/lib/supabase/server";
import { SectionHeading } from "@/components/ui/misc";
import { DeleteAccount, SettingsForm } from "@/components/dashboard/clients";
import { features } from "@/config/env";

export default async function SettingsPage() {
  const ws = await workspace();
  let prefs: Record<string, string> = { language: "en", report_depth: "standard", ai_provider: "anthropic", house_system: "placidus", bazi_day_boundary: "midnight", bazi_solar_time: "clock", numerology_y: "consonant" };
  if (ws.mode === "live") {
    const sb = await supabaseServer();
    const { data: u } = await sb!.auth.getUser();
    const { data } = await sb!.from("user_preferences").select("*").eq("user_id", u.user!.id).maybeSingle();
    if (data) prefs = { ...prefs, ...Object.fromEntries(Object.entries(data).filter(([k]) => k in prefs).map(([k, v]) => [k, String(v)])) };
  }
  return (
    <div className="space-y-10">
      <SectionHeading eyebrow="Account" title="Settings" description={ws.mode === "live" ? `Signed in as ${ws.email}` : "Demo mode — changes are not saved."} />
      <section className="rounded-xl border border-line bg-white p-6">
        <h2 className="mb-1 font-serif text-xl">Calculation & report preferences</h2>
        <p className="mb-5 text-sm text-muted">Conventions are part of the calculation hash: changing them produces a new, separately cached run.</p>
        <SettingsForm initial={prefs} ai={features.ai} demo={ws.mode === "demo"} />
      </section>
      <section className="rounded-xl border border-line bg-white p-6 text-sm text-ink-2">
        <h2 className="mb-3 font-serif text-xl text-ink">Data & privacy</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Your profiles, runs, reports and orders are readable only by your account (row-level security).</li>
          <li>AI providers receive calculated results — not your email or account id.</li>
          <li>Profiles can be edited or deleted from each profile page.</li>
        </ul>
      </section>
      <section className="rounded-xl border border-[#e8c9c9] bg-[#fbf3f3] p-6">
        <h2 className="mb-3 font-serif text-xl text-[#8a2f2f]">Delete account</h2>
        <DeleteAccount demo={ws.mode === "demo"} />
      </section>
    </div>
  );
}
