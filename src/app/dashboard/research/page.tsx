import { workspace, loadProfiles } from "@/lib/data/workspace";
import { listResearchJobs, listSources } from "@/lib/data/reports";
import { SectionHeading, Stat, EmptyState, Notice } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { SEARCH_PROVIDERS, providerChain } from "@/services/research/providers";
import { planQueries } from "@/services/research";
import { calculateAll } from "@/modules/engine";
import { toBirthInput } from "@/lib/validation/birth";
import { SYSTEMS } from "@/modules/registry";
import { Library } from "lucide-react";

type Source = { id: string; url: string; domain: string; title: string | null; category: string; verification_status: string; is_broken: boolean; retrieved_at: string; last_checked_at: string | null; summary: string | null; reliability: { score?: number; factors?: string[] }; research_systems: { system_id: string }[] };

export default async function ResearchPage() {
  const ws = await workspace();
  const { profiles } = await loadProfiles();
  const sources = (ws.mode === "live" ? await listSources(200) : []) as Source[];
  const jobs = ws.mode === "live" ? await listResearchJobs() : [];
  const chain = providerChain();
  const plan = profiles[0] ? planQueries(calculateAll(toBirthInput(profiles[0].form)), profiles[0].form.preferredLanguage) : [];
  const pending = SYSTEMS.flatMap((s) => s.methodology.references.filter((r) => r.verification === "pending").map((r) => ({ system: s.name, ref: r.title })));
  const stale = sources.filter((s) => !s.last_checked_at || Date.now() - Date.parse(s.last_checked_at) > 30 * 86400e3).length;
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Research center" title="Sources, verification and freshness" description="References are discovered through search APIs, fetched only where robots.txt allows, classified A–F, and stored as metadata plus short extracts. Web content is treated as untrusted data." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sources found" value={sources.length} />
        <Stat label="Passed checks" value={sources.filter((s) => s.verification_status === "verified").length} />
        <Stat label="Broken links" value={sources.filter((s) => s.is_broken).length} />
        <Stat label="Not checked in 30 days" value={stale} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="mb-3 text-sm font-medium">Search providers</p>
          <ul className="space-y-2 text-sm">
            {SEARCH_PROVIDERS.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <a href={p.docs} target="_blank" rel="noreferrer" className="hover:underline">{p.id}</a>
                <span className={p.configured ? "text-emerald-700" : "text-muted"}>{p.configured ? (chain[0]?.id === p.id ? "primary" : "fallback") : "not configured"}</span>
              </li>
            ))}
          </ul>
          {!chain.length && <Notice className="mt-4" tone="warn">No search provider is configured. Reports are produced without online research and interpretive claims stay UNVERIFIED.</Notice>}
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="mb-3 text-sm font-medium">Research plan for “{profiles[0]?.label ?? "—"}”</p>
          <ul className="space-y-2 text-sm">
            {plan.map((q) => <li key={q.query} className="flex gap-2"><Badge className="border-line text-muted">{q.purpose}</Badge><span>{q.query}</span></li>)}
          </ul>
        </div>
      </div>
      {sources.length ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-paper text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-2">Source</th><th className="px-4 py-2">Cat.</th><th className="px-4 py-2">Score</th><th className="px-4 py-2">Systems</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Checked</th></tr></thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id} className="border-t border-line/70 align-top">
                  <td className="max-w-md px-4 py-2"><a className="font-medium text-calc hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title ?? s.url}</a><span className="block text-xs text-muted">{s.domain}</span>{s.summary && <span className="mt-1 block text-xs text-ink-2">“{s.summary.slice(0, 180)}…”</span>}</td>
                  <td className="px-4 py-2 font-serif text-lg text-gold">{s.category}</td>
                  <td className="px-4 py-2" title={s.reliability?.factors?.join("\n")}>{s.reliability?.score ?? "—"}</td>
                  <td className="px-4 py-2 text-xs">{s.research_systems.map((x) => x.system_id).join(", ")}</td>
                  <td className="px-4 py-2"><Badge className={s.is_broken ? "border-[#e8c9c9] text-[#8a2f2f]" : s.verification_status === "verified" ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800"}>{s.is_broken ? "broken" : s.verification_status}</Badge></td>
                  <td className="px-4 py-2 text-xs text-muted">{(s.last_checked_at ?? s.retrieved_at).slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Library className="h-5 w-5" />} title="No sources stored yet">{ws.mode === "demo" ? "Research requires Supabase and a search API key." : "Sources appear here after your first report generation."}</EmptyState>
      )}
      <div className="rounded-xl border border-line bg-white p-5">
        <p className="mb-3 text-sm font-medium">Methodology references awaiting verification ({pending.length})</p>
        <ul className="grid gap-2 text-sm md:grid-cols-2">{pending.map((p) => <li key={p.system + p.ref} className="rounded-lg border border-dashed border-line px-3 py-2"><span className="text-xs text-muted">{p.system}</span><br />{p.ref}</li>)}</ul>
      </div>
      {jobs.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="mb-3 text-sm font-medium">Research history</p>
          <ul className="space-y-1 text-sm">{jobs.map((j: { id: string; query: string; status: string; created_at: string; system_id: string }) => <li key={j.id} className="flex justify-between gap-3"><span className="truncate">{j.system_id}: {j.query}</span><span className="shrink-0 text-xs text-muted">{j.status} · {j.created_at.slice(0, 10)}</span></li>)}</ul>
        </div>
      )}
    </div>
  );
}
