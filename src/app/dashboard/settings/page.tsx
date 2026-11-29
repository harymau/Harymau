import { workspace } from "@/lib/data/workspace";
import { supabaseServer } from "@/lib/supabase/server";
import { SectionHeading } from "@/components/ui/misc";
import { DeleteAccount, SettingsForm } from "@/components/dashboard/clients";
import { features } from "@/config/env";

export default async function SettingsPage() {
  const ws = await workspace();
  let prefs: Record<string, string> = { language: "id", report_depth: "standard", ai_provider: "anthropic", house_system: "placidus", bazi_day_boundary: "midnight", bazi_solar_time: "clock", numerology_y: "consonant" };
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
      <SectionHeading eyebrow="Akun" title="Pengaturan" description={ws.mode === "live" ? `Masuk sebagai ${ws.email}` : "Mode demo — perubahan tidak disimpan."} />
      <section className="glass rounded-3xl border p-6">
        <h2 className="mb-1 text-xl font-semibold">Preferensi perhitungan & laporan</h2>
        <p className="mb-5 text-sm text-muted">Konvensi termasuk dalam hash perhitungan: mengubahnya menghasilkan perhitungan baru yang disimpan terpisah.</p>
        <SettingsForm initial={prefs} ai={features.ai} demo={ws.mode === "demo"} />
      </section>
      <section className="glass rounded-3xl border p-6 text-sm text-ink-2">
        <h2 className="mb-3 text-xl font-semibold text-ink">Data & privasi</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Profil, perhitungan, dan laporanmu hanya bisa dibaca akunmu (row-level security).</li>
          <li>Data aplikasi ini ada di schema database tersendiri, terpisah dari aplikasi lain di proyek Supabase yang sama.</li>
          <li>Penyedia AI hanya menerima hasil perhitungan — bukan email atau id akunmu.</li>
          <li>Kartu Story tidak pernah memuat tanggal, jam, tempat lahir, zodiak, shio, maupun weton.</li>
        </ul>
      </section>
      <section className="rounded-3xl border border-rose-400/30 bg-rose-500/10 p-6">
        <h2 className="mb-1 text-xl font-semibold text-rose-200">Hapus data saya</h2>
        <p className="mb-4 text-sm text-ink-2">Menghapus semua profil, perhitungan, dan laporan di aplikasi ini. Akun login (yang mungkin dipakai aplikasi lain) tidak ikut dihapus.</p>
        <DeleteAccount demo={ws.mode === "demo"} />
      </section>
    </div>
  );
}
