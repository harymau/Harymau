import Link from "next/link";
import { Activity, Library, Layers, ScrollText, UserCog } from "lucide-react";
import { adminContext, adminOverview } from "@/lib/data/admin";
import { SectionHeading, Stat } from "@/components/ui/misc";
import { features, env } from "@/config/env";
import { SYSTEMS } from "@/modules/registry";
import { ENGINE_VERSION } from "@/modules/engine";
import { DB_SCHEMA } from "@/config/supabase-shared";

export default async function AdminHome() {
  const ctx = await adminContext();
  const o = ctx.mode === "admin" ? await adminOverview(ctx.admin) : null;
  const integrations: [string, boolean, string][] = [
    ["Supabase (database & login)", features.supabase, `schema ${DB_SCHEMA}`],
    ["Service role (proses latar & admin)", features.serviceRole, "SUPABASE_SERVICE_ROLE_KEY"],
    ["Anthropic Claude", features.ai.anthropic, env.anthropicModel],
    ["Google Gemini", features.ai.gemini, env.geminiModel],
    ["OpenAI", features.ai.openai, env.openaiModel],
    ["Brave Search", features.research.brave, "riset"],
    ["Tavily", features.research.tavily, "riset"],
    ["Google Programmable Search", features.research.google_cse, "riset"],
    ["SerpAPI", features.research.serpapi, "riset"],
    ["Google Places & Time Zone", features.googleMaps, "geocoding"],
    ["Cron (cek tautan)", !!env.cronSecret, "CRON_SECRET"],
    ["Admin bootstrap", env.adminEmails.length > 0, `${env.adminEmails.length} email di ADMIN_EMAILS`],
  ];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title="Panel Admin" description={`Mesin v${ENGINE_VERSION} · ${SYSTEMS.length} modul perhitungan. Semua aksi admin tercatat di log audit.`} />
      {o && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Pengguna aplikasi" value={o.users} sub={`${o.admins} admin`} />
          <Stat label="Profil kelahiran" value={o.profiles} />
          <Stat label="Laporan" value={o.reports} sub={`${o.reportsFailed} gagal`} />
          <Stat label="Sumber riset" value={o.sources} sub={`${o.sourcesBroken} tautan rusak`} />
          <Stat label="Proses berjalan" value={o.jobsRunning} />
          <Stat label="Proses gagal" value={o.jobsFailed} />
          {Object.entries(o.tokens).map(([p, t]) => <Stat key={p} label={`Token AI ${p} (30 hari)`} value={(t.in + t.out).toLocaleString("id-ID")} sub={`${t.n} permintaan`} />)}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["/admin/users", "Pengguna & peran", "Lihat pengguna aplikasi, jumlah profil & laporan, dan atur admin.", UserCog],
          ["/admin/sources", "Moderasi sumber", "Verifikasi atau tolak sumber hasil riset sebelum dipakai AI.", Library],
          ["/admin/jobs", "Proses laporan", "Pantau langkah tiap laporan, ulangi yang gagal.", Activity],
          ["/admin/systems", "Registri sistem", "Aktifkan atau nonaktifkan sistem di katalog.", Layers],
          ["/admin/audit", "Log audit", "Jejak semua perubahan penting.", ScrollText],
        ].map(([h, t, d, Icon]) => {
          const I = Icon as typeof Library;
          return (
            <Link key={h as string} href={h as string} className="glass group rounded-3xl border p-5 transition hover:border-violet-400/50">
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/30 p-2.5 ring-1 ring-white/20"><I className="h-5 w-5 text-white" /></span>
              <p className="mt-3 text-lg font-semibold">{t as string}</p>
              <p className="mt-1 text-sm text-muted">{d as string}</p>
            </Link>
          );
        })}
      </div>
      <div className="glass rounded-3xl border p-5">
        <p className="mb-3 text-lg font-semibold">Status integrasi</p>
        <ul className="divide-y divide-white/10 text-sm">
          {integrations.map(([k, on, note]) => (
            <li key={k} className="flex items-center justify-between gap-3 py-2.5">
              <span>{k}<span className="ml-2 text-xs text-muted">{note}</span></span>
              <span className={on ? "text-emerald-300" : "text-muted"}>{on ? "aktif" : "belum dikonfigurasi"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
