import Link from "next/link";
import { ArrowRight, FileText, Library, Plus, Users } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { listReports, listOrders, listSources } from "@/lib/data/reports";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { SectionHeading, Stat, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { features } from "@/config/env";

export default async function DashboardHome() {
  const { ws, profiles } = await loadProfiles();
  const live = ws.mode === "live";
  const [reports, orders, sources] = live ? await Promise.all([listReports(), listOrders(), listSources(200)]) : [[], [], []];
  const first = profiles[0];
  const run = first ? calculateAll(toBirthInput(first.form)) : null;
  const integrations = [
    ["Database & auth", features.supabase],
    ["AI synthesis", features.ai.anthropic || features.ai.gemini || features.ai.openai],
    ["Online research", Object.values(features.research).some(Boolean)],
    ["Google Places", features.googleMaps],
    ["Payments", features.payments.midtrans || features.payments.stripe || features.payments.mock],
  ] as const;

  return (
    <div className="space-y-10">
      <SectionHeading eyebrow="Workspace" title={live ? "Your birth intelligence workspace" : "Demo workspace"} description="Profiles, calculations, researched reports and sources in one place." action={<ButtonLink href="/dashboard/profiles/new"><Plus className="h-4 w-4" /> New profile</ButtonLink>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Birth profiles" value={profiles.length} sub={live ? "saved, private" : "fictional samples"} />
        <Stat label="Reports" value={reports.length} sub={`${reports.filter((r) => r.status === "completed").length} completed`} />
        <Stat label="Sources stored" value={sources.length} sub={`${sources.filter((s: { verification_status: string }) => s.verification_status === "verified").length} passed checks`} />
        <Stat label="Unlocked PDFs" value={orders.filter((o) => o.status === "paid").length} sub="licensed & password-locked" />
      </div>

      {!first ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No birth profiles yet" action={<ButtonLink href="/dashboard/profiles/new">Create your first profile</ButtonLink>}>Add birth data once; every system is calculated and cached automatically.</EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-xl border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">System availability</p>
                <p className="font-serif text-xl">{first.label}</p>
              </div>
              <Link className="text-sm text-calc hover:underline" href={`/dashboard/profiles/${first.id}`}>Open profile →</Link>
            </div>
            <ul className="divide-y divide-line/70">
              {run!.results.map((r) => (
                <li key={r.systemId} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0"><span className="block font-medium">{r.name}</span><span className="block truncate text-xs text-muted">{r.summary}</span></span>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-6">
            <div className="rounded-xl border border-line bg-white p-5">
              <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">Saved profiles</p>
              <ul className="space-y-2">
                {profiles.slice(0, 6).map((p) => (
                  <li key={p.id}><Link href={`/dashboard/profiles/${p.id}`} className="flex items-center justify-between rounded-lg border border-line/70 px-3 py-2 text-sm hover:border-gold/60"><span>{p.label}</span><span className="text-xs text-muted">{p.form.date}</span></Link></li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-white p-5">
              <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">Recent reports</p>
              {reports.length ? (
                <ul className="space-y-2 text-sm">{reports.slice(0, 5).map((r) => <li key={r.id}><Link className="flex items-center gap-2 hover:text-navy" href={`/dashboard/reports/${r.id}`}><FileText className="h-4 w-4 text-gold" /><span className="flex-1 truncate">{r.title}</span><span className="text-xs text-muted">{r.status}</span></Link></li>)}</ul>
              ) : <p className="text-sm text-muted">No reports yet. <Link className="text-calc hover:underline" href="/dashboard/reports">Generate one →</Link></p>}
            </div>
            <div className="rounded-xl border border-line bg-white p-5">
              <p className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted"><Library className="h-3.5 w-3.5" /> Integrations</p>
              <ul className="space-y-1.5 text-sm">
                {integrations.map(([k, on]) => <li key={k} className="flex justify-between"><span>{k}</span><span className={on ? "text-emerald-700" : "text-muted"}>{on ? "connected" : "not configured"}</span></li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["/dashboard/yearly", "Yearly cycles", "Transits, dasha, annual pillar and personal year for any year."],
          ["/dashboard/compare", "Cross-system comparison", "Every system side by side — across profiles too."],
          ["/dashboard/research", "Research center", "Sources, verification and freshness."],
        ].map(([h, t, d]) => (
          <Link key={h} href={h} className="group rounded-xl border border-line bg-white/70 p-5 hover:border-gold/60">
            <p className="font-serif text-lg">{t}</p>
            <p className="mt-1 text-sm text-muted">{d}</p>
            <ArrowRight className="mt-3 h-4 w-4 text-gold transition group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
