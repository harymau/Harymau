import Link from "next/link";
import { Logo } from "./logo";
import { getT } from "@/i18n/server";

export async function Footer() {
  const { t } = await getT();
  const COLS = [
    { title: t("Produk", "Product"), links: [["/calculator", t("Kalkulator gratis", "Free calculator")], ["/sample-report", t("Contoh laporan", "Sample report")], ["/dashboard", "Dashboard"]] },
    { title: t("Sistem", "Systems"), links: [["/systems/western", t("Astrologi Barat", "Western Astrology")], ["/systems/bazi", "BaZi"], ["/systems/jyotish", "Jyotish"], ["/systems/primbon", t("Weton Jawa", "Javanese Weton")]] },
    { title: t("Integritas", "Integrity"), links: [["/methodology", t("Metodologi", "Methodology")], ["/methodology#labels", t("Label pernyataan", "Statement labels")], ["/methodology#research", t("Kebijakan riset", "Research policy")], ["/privacy", t("Privasi", "Privacy")]] },
  ];
  return (
    <footer className="mt-24 px-3 pb-24 md:pb-6">
      <div className="glass mx-auto max-w-6xl rounded-3xl border">
        <div className="grid gap-10 px-6 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-10">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-muted">{t("Platform riset untuk tradisi kelahiran yang terdokumentasi — perhitungan yang bisa diaudit, tafsiran yang bisa ditelusuri.", "A research platform for documented birth traditions — auditable calculations, traceable interpretations.")}</p>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-300">{c.title}</p>
              <ul className="space-y-2 text-sm">
                {c.links.map(([h, l]) => <li key={h}><Link className="text-ink-2 hover:text-white" href={h}>{l}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="border-t border-white/10 px-6 py-5 text-xs text-muted md:px-10">
          {t("Tafsiran simbolis adalah materi budaya, bukan temuan ilmiah atau ramalan. Bukan nasihat medis, keuangan, hukum, maupun psikologis.", "Symbolic interpretations are cultural material, not scientific findings or predictions. Not medical, financial, legal or psychological advice.")} © {new Date().getFullYear()} Birth Intelligence.
        </p>
      </div>
    </footer>
  );
}
