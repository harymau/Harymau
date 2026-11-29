import Link from "next/link";
import { ArrowRight, CalendarRange, FileText, GitCompare, Library, Plus, Sparkles, Users } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { listReports, listSources } from "@/lib/data/reports";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { characterProfile } from "@/services/character";
import { SectionHeading, Stat, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { ShareCardButton } from "@/components/share/share-card";
import { features } from "@/config/env";
import { getT } from "@/i18n/server";

export default async function DashboardHome() {
  const { ws, profiles } = await loadProfiles();
  const { lang, t } = await getT();
  const live = ws.mode === "live";
  const [reports, sources] = live ? await Promise.all([listReports(), listSources(200)]) : [[], []];
  const first = profiles[0];
  const run = first ? calculateAll(toBirthInput(first.form), { lang }) : null;
  const ch = run ? characterProfile(run) : null;
  const integrations = [
    [t("Database & login", "Database & login"), features.supabase],
    [t("Sintesis AI", "AI synthesis"), features.ai.anthropic || features.ai.gemini || features.ai.openai],
    [t("Riset daring", "Online research"), Object.values(features.research).some(Boolean)],
    ["Google Places", features.googleMaps],
  ] as const;

  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Ruang kerja", "Workspace")} title={live ? t("Halo, selamat datang kembali", "Hi, welcome back") : t("Ruang kerja demo", "Demo workspace")} description={t("Profil, kesimpulan karakter, laporan, dan sumber riset dalam satu tempat.", "Profiles, character conclusions, reports and research sources in one place.")} action={<ButtonLink href="/dashboard/profiles/new"><Plus className="h-4 w-4" /> {t("Profil baru", "New profile")}</ButtonLink>} />

      {!first || !ch || !run ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title={t("Belum ada profil kelahiran", "No birth profiles yet")} action={<ButtonLink href="/dashboard/profiles/new">{t("Buat profil pertama", "Create your first profile")}</ButtonLink>}>{t("Isi data kelahiran sekali; semua sistem dihitung dan disimpan otomatis.", "Enter birth data once; every system is calculated and saved automatically.")}</EmptyState>
      ) : (
        <>
          <div className="glass relative overflow-hidden rounded-[2rem] border p-6 md:p-8 ring-iridescent">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500/30 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-violet-200"><Sparkles className="h-3.5 w-3.5" /> {t("Kesimpulan", "Conclusion")} · {first.label}</p>
                <p className="mt-2 text-3xl font-semibold md:text-4xl"><span className="text-iridescent">{ch.archetype}</span></p>
                <p className="mt-1 text-ink-2">{ch.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ShareCardButton source={{ profileId: first.id }} />
                <ButtonLink href={`/dashboard/profiles/${first.id}`} variant="outline">{t("Lihat detail", "View details")}</ButtonLink>
              </div>
            </div>
            <p className="relative mt-5 max-w-3xl text-sm leading-relaxed text-ink-2">{ch.summary}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t("Profil kelahiran", "Birth profiles")} value={profiles.length} sub={live ? t("tersimpan, privat", "saved, private") : t("contoh fiktif", "fictional samples")} />
            <Stat label={t("Laporan", "Reports")} value={reports.length} sub={`${reports.filter((r) => r.status === "completed").length} ${t("selesai", "completed")}`} />
            <Stat label={t("Sumber riset", "Research sources")} value={sources.length} sub={`${sources.filter((s: { verification_status: string }) => s.verification_status === "verified").length} ${t("lolos pemeriksaan", "passed checks")}`} />
            <Stat label={t("Sistem dihitung", "Systems calculated")} value={run.results.filter((r) => r.status === "available" || r.status === "partial").length} sub={t("untuk profil pertama", "for the first profile")} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="glass rounded-3xl border p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-lg font-semibold">{t("Ketersediaan sistem", "System availability")}</p>
                <Link className="text-sm text-calc hover:underline" href={`/dashboard/profiles/${first.id}`}>{t("Buka profil →", "Open profile →")}</Link>
              </div>
              <ul className="divide-y divide-white/10">
                {run.results.map((r) => (
                  <li key={r.systemId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0"><span className="block font-medium">{r.name}</span><span className="block truncate text-xs text-muted">{r.summary}</span></span>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-6">
              <div className="glass rounded-3xl border p-5">
                <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">{t("Profil tersimpan", "Saved profiles")}</p>
                <ul className="space-y-2">
                  {profiles.slice(0, 6).map((p) => (
                    <li key={p.id}><Link href={`/dashboard/profiles/${p.id}`} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm hover:border-violet-400/50"><span>{p.label}</span><span className="text-xs text-muted">{p.form.date}</span></Link></li>
                  ))}
                </ul>
              </div>
              <div className="glass rounded-3xl border p-5">
                <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">{t("Laporan terbaru", "Latest reports")}</p>
                {reports.length ? (
                  <ul className="space-y-2 text-sm">{reports.slice(0, 5).map((r) => <li key={r.id}><Link className="flex items-center gap-2 hover:text-white" href={`/dashboard/reports/${r.id}`}><FileText className="h-4 w-4 text-violet-300" /><span className="flex-1 truncate">{r.title}</span><span className="text-xs text-muted">{r.status}</span></Link></li>)}</ul>
                ) : <p className="text-sm text-muted">{t("Belum ada laporan.", "No reports yet.")} <Link className="text-calc hover:underline" href="/dashboard/reports">{t("Buat sekarang →", "Create one →")}</Link></p>}
              </div>
              <div className="glass rounded-3xl border p-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted"><Library className="h-3.5 w-3.5" /> {t("Integrasi", "Integrations")}</p>
                <ul className="space-y-1.5 text-sm">
                  {integrations.map(([k, on]) => <li key={k} className="flex justify-between"><span>{k}</span><span className={on ? "text-emerald-300" : "text-muted"}>{on ? t("terhubung", "connected") : t("belum dikonfigurasi", "not configured")}</span></li>)}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["/dashboard/yearly", t("Siklus tahunan", "Yearly cycles"), t("Transit, dasha, pilar tahunan dan tahun pribadi untuk tahun pilihan.", "Transits, dashas, annual pillar and personal year for a chosen year."), CalendarRange],
          ["/dashboard/compare", t("Bandingkan", "Compare"), t("Semua sistem berdampingan — juga antar-profil.", "All systems side by side — also across profiles."), GitCompare],
          ["/dashboard/research", t("Pusat riset", "Research center"), t("Sumber, verifikasi dan kesegaran data.", "Sources, verification and data freshness."), Library],
        ].map(([h, ttl, d, Icon]) => {
          const I = Icon as typeof Library;
          return (
            <Link key={h as string} href={h as string} className="glass group rounded-3xl border p-5 transition hover:border-violet-400/50">
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/30 p-2.5 ring-1 ring-white/20"><I className="h-5 w-5 text-white" /></span>
              <p className="mt-3 text-lg font-semibold">{ttl as string}</p>
              <p className="mt-1 text-sm text-muted">{d as string}</p>
              <ArrowRight className="mt-3 h-4 w-4 text-violet-300 transition group-hover:translate-x-1" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
