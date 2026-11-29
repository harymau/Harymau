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

export default async function DashboardHome() {
  const { ws, profiles } = await loadProfiles();
  const live = ws.mode === "live";
  const [reports, sources] = live ? await Promise.all([listReports(), listSources(200)]) : [[], []];
  const first = profiles[0];
  const run = first ? calculateAll(toBirthInput(first.form)) : null;
  const ch = run ? characterProfile(run) : null;
  const integrations = [
    ["Database & login", features.supabase],
    ["Sintesis AI", features.ai.anthropic || features.ai.gemini || features.ai.openai],
    ["Riset daring", Object.values(features.research).some(Boolean)],
    ["Google Places", features.googleMaps],
  ] as const;

  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Ruang kerja" title={live ? "Halo, selamat datang kembali" : "Ruang kerja demo"} description="Profil, kesimpulan karakter, laporan, dan sumber riset dalam satu tempat." action={<ButtonLink href="/dashboard/profiles/new"><Plus className="h-4 w-4" /> Profil baru</ButtonLink>} />

      {!first || !ch || !run ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="Belum ada profil kelahiran" action={<ButtonLink href="/dashboard/profiles/new">Buat profil pertama</ButtonLink>}>Isi data kelahiran sekali; semua sistem dihitung dan disimpan otomatis.</EmptyState>
      ) : (
        <>
          <div className="glass relative overflow-hidden rounded-[2rem] border p-6 md:p-8 ring-iridescent">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500/30 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-violet-200"><Sparkles className="h-3.5 w-3.5" /> Kesimpulan · {first.label}</p>
                <p className="mt-2 text-3xl font-semibold md:text-4xl"><span className="text-iridescent">{ch.archetype}</span></p>
                <p className="mt-1 text-ink-2">{ch.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ShareCardButton source={{ profileId: first.id }} />
                <ButtonLink href={`/dashboard/profiles/${first.id}`} variant="outline">Lihat detail</ButtonLink>
              </div>
            </div>
            <p className="relative mt-5 max-w-3xl text-sm leading-relaxed text-ink-2">{ch.summary}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Profil kelahiran" value={profiles.length} sub={live ? "tersimpan, privat" : "contoh fiktif"} />
            <Stat label="Laporan" value={reports.length} sub={`${reports.filter((r) => r.status === "completed").length} selesai`} />
            <Stat label="Sumber riset" value={sources.length} sub={`${sources.filter((s: { verification_status: string }) => s.verification_status === "verified").length} lolos pemeriksaan`} />
            <Stat label="Sistem dihitung" value={run.results.filter((r) => r.status === "available" || r.status === "partial").length} sub="untuk profil pertama" />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="glass rounded-3xl border p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-lg font-semibold">Ketersediaan sistem</p>
                <Link className="text-sm text-calc hover:underline" href={`/dashboard/profiles/${first.id}`}>Buka profil →</Link>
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
                <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">Profil tersimpan</p>
                <ul className="space-y-2">
                  {profiles.slice(0, 6).map((p) => (
                    <li key={p.id}><Link href={`/dashboard/profiles/${p.id}`} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm hover:border-violet-400/50"><span>{p.label}</span><span className="text-xs text-muted">{p.form.date}</span></Link></li>
                  ))}
                </ul>
              </div>
              <div className="glass rounded-3xl border p-5">
                <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted">Laporan terbaru</p>
                {reports.length ? (
                  <ul className="space-y-2 text-sm">{reports.slice(0, 5).map((r) => <li key={r.id}><Link className="flex items-center gap-2 hover:text-white" href={`/dashboard/reports/${r.id}`}><FileText className="h-4 w-4 text-violet-300" /><span className="flex-1 truncate">{r.title}</span><span className="text-xs text-muted">{r.status}</span></Link></li>)}</ul>
                ) : <p className="text-sm text-muted">Belum ada laporan. <Link className="text-calc hover:underline" href="/dashboard/reports">Buat sekarang →</Link></p>}
              </div>
              <div className="glass rounded-3xl border p-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted"><Library className="h-3.5 w-3.5" /> Integrasi</p>
                <ul className="space-y-1.5 text-sm">
                  {integrations.map(([k, on]) => <li key={k} className="flex justify-between"><span>{k}</span><span className={on ? "text-emerald-300" : "text-muted"}>{on ? "terhubung" : "belum dikonfigurasi"}</span></li>)}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["/dashboard/yearly", "Siklus tahunan", "Transit, dasha, pilar tahunan dan tahun pribadi untuk tahun pilihan.", CalendarRange],
          ["/dashboard/compare", "Bandingkan", "Semua sistem berdampingan — juga antar-profil.", GitCompare],
          ["/dashboard/research", "Pusat riset", "Sumber, verifikasi dan kesegaran data.", Library],
        ].map(([h, t, d, Icon]) => {
          const I = Icon as typeof Library;
          return (
            <Link key={h as string} href={h as string} className="glass group rounded-3xl border p-5 transition hover:border-violet-400/50">
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/30 p-2.5 ring-1 ring-white/20"><I className="h-5 w-5 text-white" /></span>
              <p className="mt-3 text-lg font-semibold">{t as string}</p>
              <p className="mt-1 text-sm text-muted">{d as string}</p>
              <ArrowRight className="mt-3 h-4 w-4 text-violet-300 transition group-hover:translate-x-1" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
