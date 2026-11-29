import { workspace, loadProfiles } from "@/lib/data/workspace";
import { listResearchJobs, listSources } from "@/lib/data/reports";
import { SectionHeading, Stat, EmptyState, Notice } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { SEARCH_PROVIDERS, providerChain } from "@/services/research/providers";
import { planQueries } from "@/services/research";
import { calculateAll } from "@/modules/engine";
import { toBirthInput } from "@/lib/validation/birth";
import { SYSTEMS, sysName } from "@/modules/registry";
import { getT } from "@/i18n/server";
import { Library } from "lucide-react";

type Source = { id: string; url: string; domain: string; title: string | null; category: string; verification_status: string; is_broken: boolean; retrieved_at: string; last_checked_at: string | null; summary: string | null; reliability: { score?: number; factors?: string[] }; research_systems: { system_id: string }[] };

export default async function ResearchPage() {
  const ws = await workspace();
  const { lang, t } = await getT();
  const { profiles } = await loadProfiles();
  const sources = (ws.mode === "live" ? await listSources(200) : []) as Source[];
  const jobs = ws.mode === "live" ? await listResearchJobs() : [];
  const chain = providerChain();
  const plan = profiles[0] ? planQueries(calculateAll(toBirthInput(profiles[0].form), { lang }), lang) : [];
  const pending = SYSTEMS.flatMap((s) => s.methodology.references.filter((r) => r.verification === "pending").map((r) => ({ system: sysName(s, lang), ref: r.title })));
  const stale = sources.filter((s) => !s.last_checked_at || Date.now() - Date.parse(s.last_checked_at) > 30 * 86400e3).length;
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Pusat riset", "Research center")} title={t("Sumber, verifikasi & kesegaran", "Sources, verification & freshness")} description={t("Referensi ditemukan lewat API pencarian, hanya diambil bila robots.txt mengizinkan, diklasifikasi A–F, dan disimpan sebagai metadata plus kutipan pendek. Konten web diperlakukan sebagai data tak tepercaya.", "References are found via search APIs, fetched only when robots.txt allows, graded A–F and stored as metadata plus a short excerpt. Web content is treated as untrusted data.")} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t("Sumber ditemukan", "Sources found")} value={sources.length} />
        <Stat label={t("Lolos pemeriksaan", "Passed checks")} value={sources.filter((s) => s.verification_status === "verified").length} />
        <Stat label={t("Tautan rusak", "Broken links")} value={sources.filter((s) => s.is_broken).length} />
        <Stat label={t("Belum dicek 30 hari", "Unchecked for 30 days")} value={stale} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-3xl border p-5">
          <p className="mb-3 text-sm font-medium">{t("Penyedia pencarian", "Search providers")}</p>
          <ul className="space-y-2 text-sm">
            {SEARCH_PROVIDERS.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <a href={p.docs} target="_blank" rel="noreferrer" className="hover:underline">{p.id}</a>
                <span className={p.configured ? "text-emerald-300" : "text-muted"}>{p.configured ? (chain[0]?.id === p.id ? t("utama", "primary") : t("cadangan", "fallback")) : t("belum dikonfigurasi", "not configured")}</span>
              </li>
            ))}
          </ul>
          {!chain.length && <Notice className="mt-4" tone="warn">{t("Belum ada penyedia pencarian. Laporan dibuat tanpa riset daring dan klaim tafsiran tetap BELUM TERVERIFIKASI.", "No search provider yet. Reports are generated without online research and interpretation claims stay UNVERIFIED.")}</Notice>}
        </div>
        <div className="glass rounded-3xl border p-5">
          <p className="mb-3 text-sm font-medium">{t("Rencana riset untuk", "Research plan for")} “{profiles[0]?.label ?? "—"}”</p>
          <ul className="space-y-2 text-sm">
            {plan.map((q) => <li key={q.query} className="flex gap-2"><Badge className="border-line text-muted">{q.purpose}</Badge><span>{q.query}</span></li>)}
          </ul>
        </div>
      </div>
      {sources.length ? (
        <div className="overflow-x-auto glass rounded-3xl border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-2">{t("Sumber", "Source")}</th><th className="px-4 py-2">{t("Kat.", "Cat.")}</th><th className="px-4 py-2">{t("Skor", "Score")}</th><th className="px-4 py-2">{t("Sistem", "Systems")}</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">{t("Dicek", "Checked")}</th></tr></thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id} className="border-t border-white/10 align-top">
                  <td className="max-w-md px-4 py-2"><a className="font-medium text-calc hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title ?? s.url}</a><span className="block text-xs text-muted">{s.domain}</span>{s.summary && <span className="mt-1 block text-xs text-ink-2">“{s.summary.slice(0, 180)}…”</span>}</td>
                  <td className="px-4 py-2 text-lg font-semibold text-violet-300">{s.category}</td>
                  <td className="px-4 py-2" title={s.reliability?.factors?.join("\n")}>{s.reliability?.score ?? "—"}</td>
                  <td className="px-4 py-2 text-xs">{s.research_systems.map((x) => x.system_id).join(", ")}</td>
                  <td className="px-4 py-2"><Badge className={s.is_broken ? "border-rose-400/30 text-rose-300" : s.verification_status === "verified" ? "border-emerald-400/30 text-emerald-300" : "border-amber-400/30 text-amber-300"}>{s.is_broken ? t("rusak", "broken") : s.verification_status === "verified" ? t("terverifikasi", "verified") : t("belum terverifikasi", "unverified")}</Badge></td>
                  <td className="px-4 py-2 text-xs text-muted">{(s.last_checked_at ?? s.retrieved_at).slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Library className="h-5 w-5" />} title={t("Belum ada sumber tersimpan", "No stored sources yet")}>{ws.mode === "demo" ? t("Riset membutuhkan Supabase dan kunci API pencarian.", "Research requires Supabase and a search API key.") : t("Sumber muncul di sini setelah laporan pertamamu dibuat.", "Sources appear here after your first report is generated.")}</EmptyState>
      )}
      <div className="glass rounded-3xl border p-5">
        <p className="mb-3 text-sm font-medium">{t("Referensi metodologi yang menunggu verifikasi", "Methodology references awaiting verification")} ({pending.length})</p>
        <ul className="grid gap-2 text-sm md:grid-cols-2">{pending.map((p) => <li key={p.system + p.ref} className="rounded-2xl border border-dashed border-white/15 px-3 py-2"><span className="text-xs text-muted">{p.system}</span><br />{p.ref}</li>)}</ul>
      </div>
      {jobs.length > 0 && (
        <div className="glass rounded-3xl border p-5">
          <p className="mb-3 text-sm font-medium">{t("Riwayat riset", "Research history")}</p>
          <ul className="space-y-1 text-sm">{jobs.map((j: { id: string; query: string; status: string; created_at: string; system_id: string }) => <li key={j.id} className="flex justify-between gap-3"><span className="truncate">{j.system_id}: {j.query}</span><span className="shrink-0 text-xs text-muted">{j.status} · {j.created_at.slice(0, 10)}</span></li>)}</ul>
        </div>
      )}
    </div>
  );
}
