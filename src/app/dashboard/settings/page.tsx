import { workspace } from "@/lib/data/workspace";
import { supabaseServer } from "@/lib/supabase/server";
import { SectionHeading } from "@/components/ui/misc";
import { DeleteAccount, SettingsForm } from "@/components/dashboard/clients";
import { features } from "@/config/env";
import { getT } from "@/i18n/server";

export default async function SettingsPage() {
  const ws = await workspace();
  const { lang, t } = await getT();
  let prefs: Record<string, string> = { language: lang, report_depth: "standard", ai_provider: "anthropic", house_system: "placidus", bazi_day_boundary: "midnight", bazi_solar_time: "clock", numerology_y: "consonant" };
  if (ws.mode === "live") {
    const sb = await supabaseServer();
    const { data: u } = await sb!.auth.getUser();
    if (u.user) {
      const { data } = await sb!.from("user_preferences").select("*").eq("user_id", u.user.id).maybeSingle();
      if (data) prefs = { ...prefs, ...Object.fromEntries(Object.entries(data).filter(([k]) => k in prefs).map(([k, v]) => [k, String(v)])) };
    }
  }
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Akun", "Account")} title={t("Pengaturan", "Settings")} description={ws.mode === "live" ? `${t("Masuk sebagai", "Signed in as")} ${ws.email}` : t("Mode demo — perubahan tidak disimpan.", "Demo mode — changes are not saved.")} />
      <section className="glass rounded-3xl border p-6">
        <h2 className="mb-1 text-xl font-semibold">{t("Preferensi perhitungan & laporan", "Calculation & report preferences")}</h2>
        <p className="mb-5 text-sm text-muted">{t("Konvensi termasuk dalam hash perhitungan: mengubahnya menghasilkan perhitungan baru yang disimpan terpisah.", "Conventions are part of the calculation hash: changing them produces a new, separately stored calculation.")}</p>
        <SettingsForm initial={prefs} ai={features.ai} demo={ws.mode === "demo"} />
      </section>
      <section className="glass rounded-3xl border p-6 text-sm text-ink-2">
        <h2 className="mb-3 text-xl font-semibold text-ink">{t("Data & privasi", "Data & privacy")}</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>{t("Profil, perhitungan, dan laporanmu hanya bisa dibaca akunmu (row-level security).", "Your profiles, calculations and reports can only be read by your account (row-level security).")}</li>
          <li>{t("Data aplikasi ini ada di schema database tersendiri, terpisah dari aplikasi lain di proyek Supabase yang sama.", "This app's data lives in its own database schema, separate from other apps in the same Supabase project.")}</li>
          <li>{t("Penyedia AI hanya menerima hasil perhitungan — bukan email atau id akunmu.", "AI providers only receive calculation results — never your email or account id.")}</li>
          <li>{t("Kartu Story tidak pernah memuat tanggal, jam, tempat lahir, zodiak, shio, maupun weton.", "Story cards never contain birth date, time, place, zodiac, Chinese animal or weton.")}</li>
        </ul>
      </section>
      <section className="rounded-3xl border border-rose-400/30 bg-rose-500/10 p-6">
        <h2 className="mb-1 text-xl font-semibold text-rose-200">{t("Hapus data saya", "Delete my data")}</h2>
        <p className="mb-4 text-sm text-ink-2">{t("Menghapus semua profil, perhitungan, dan laporan di aplikasi ini. Akun login (yang mungkin dipakai aplikasi lain) tidak ikut dihapus.", "Deletes all profiles, calculations and reports in this app. Your login account (which other apps may use) is not deleted.")}</p>
        <DeleteAccount demo={ws.mode === "demo"} />
      </section>
    </div>
  );
}
