import Link from "next/link";
import { Activity, Library, Layers, ScrollText, UserCog } from "lucide-react";
import { adminContext, adminOverview } from "@/lib/data/admin";
import { getT } from "@/i18n/server";
import { SectionHeading, Stat } from "@/components/ui/misc";
import { features, env } from "@/config/env";
import { SYSTEMS } from "@/modules/registry";
import { ENGINE_VERSION } from "@/modules/engine";
import { DB_SCHEMA } from "@/config/supabase-shared";

export default async function AdminHome() {
  const ctx = await adminContext();
  const { lang, t } = await getT();
  const loc = lang === "en" ? "en-GB" : "id-ID";
  const o = ctx.mode === "admin" ? await adminOverview(ctx.admin) : null;
  const integrations: [string, boolean, string][] = [
    [t("Supabase (database & login)", "Supabase (database & login)"), features.supabase, `schema ${DB_SCHEMA}`],
    [t("Service role (proses latar & admin)", "Service role (background jobs & admin)"), features.serviceRole, "SUPABASE_SERVICE_ROLE_KEY"],
    ["Anthropic Claude", features.ai.anthropic, env.anthropicModel],
    ["Google Gemini", features.ai.gemini, env.geminiModel],
    ["OpenAI", features.ai.openai, env.openaiModel],
    ["Brave Search", features.research.brave, t("riset", "research")],
    ["Tavily", features.research.tavily, t("riset", "research")],
    ["Google Programmable Search", features.research.google_cse, t("riset", "research")],
    ["SerpAPI", features.research.serpapi, t("riset", "research")],
    ["Google Places & Time Zone", features.googleMaps, "geocoding"],
    [t("Cron (cek tautan)", "Cron (link checks)"), !!env.cronSecret, "CRON_SECRET"],
    ["Admin bootstrap", env.adminEmails.length > 0, `${env.adminEmails.length} ${t("email di", "emails in")} ADMIN_EMAILS`],
  ];
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Admin" title={t("Panel Admin", "Admin Panel")} description={t(`Mesin v${ENGINE_VERSION} · ${SYSTEMS.length} modul perhitungan. Semua aksi admin tercatat di log audit.`, `Engine v${ENGINE_VERSION} · ${SYSTEMS.length} calculation modules. Every admin action is recorded in the audit log.`)} />
      {o && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label={t("Pengguna aplikasi", "App users")} value={o.users} sub={`${o.admins} admin`} />
          <Stat label={t("Profil kelahiran", "Birth profiles")} value={o.profiles} />
          <Stat label={t("Laporan", "Reports")} value={o.reports} sub={`${o.reportsFailed} ${t("gagal", "failed")}`} />
          <Stat label={t("Sumber riset", "Research sources")} value={o.sources} sub={`${o.sourcesBroken} ${t("tautan rusak", "broken links")}`} />
          <Stat label={t("Proses berjalan", "Running jobs")} value={o.jobsRunning} />
          <Stat label={t("Proses gagal", "Failed jobs")} value={o.jobsFailed} />
          {Object.entries(o.tokens).map(([p, tk]) => <Stat key={p} label={`${t("Token AI", "AI tokens")} ${p} (${t("30 hari", "30 days")})`} value={(tk.in + tk.out).toLocaleString(loc)} sub={`${tk.n} ${t("permintaan", "requests")}`} />)}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["/admin/users", t("Pengguna & peran", "Users & roles"), t("Lihat pengguna aplikasi, jumlah profil & laporan, dan atur admin.", "See app users, profile & report counts, and manage admins."), UserCog],
          ["/admin/sources", t("Moderasi sumber", "Source moderation"), t("Verifikasi atau tolak sumber hasil riset sebelum dipakai AI.", "Verify or reject research sources before AI uses them."), Library],
          ["/admin/jobs", t("Proses laporan", "Report jobs"), t("Pantau langkah tiap laporan, ulangi yang gagal.", "Monitor each report's steps and retry failures."), Activity],
          ["/admin/systems", t("Registri sistem", "System registry"), t("Aktifkan atau nonaktifkan sistem di katalog.", "Enable or disable systems in the catalogue."), Layers],
          ["/admin/audit", t("Log audit", "Audit log"), t("Jejak semua perubahan penting.", "Trail of all important changes."), ScrollText],
        ].map(([h, ttl, d, Icon]) => {
          const I = Icon as typeof Library;
          return (
            <Link key={h as string} href={h as string} className="glass group rounded-3xl border p-5 transition hover:border-violet-400/50">
              <span className="inline-flex rounded-2xl bg-gradient-to-br from-violet-500/40 to-sky-500/30 p-2.5 ring-1 ring-white/20"><I className="h-5 w-5 text-white" /></span>
              <p className="mt-3 text-lg font-semibold">{ttl as string}</p>
              <p className="mt-1 text-sm text-muted">{d as string}</p>
            </Link>
          );
        })}
      </div>
      <div className="glass rounded-3xl border p-5">
        <p className="mb-3 text-lg font-semibold">{t("Status integrasi", "Integration status")}</p>
        <ul className="divide-y divide-white/10 text-sm">
          {integrations.map(([k, on, note]) => (
            <li key={k} className="flex items-center justify-between gap-3 py-2.5">
              <span>{k}<span className="ml-2 text-xs text-muted">{note}</span></span>
              <span className={on ? "text-emerald-300" : "text-muted"}>{on ? t("aktif", "active") : t("belum dikonfigurasi", "not configured")}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
