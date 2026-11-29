import Link from "next/link";
import { Logo } from "./logo";

const COLS = [
  { title: "Produk", links: [["/calculator", "Kalkulator gratis"], ["/sample-report", "Contoh laporan"], ["/dashboard", "Dashboard"]] },
  { title: "Sistem", links: [["/systems/western", "Astrologi Barat"], ["/systems/bazi", "BaZi"], ["/systems/jyotish", "Jyotish"], ["/systems/primbon", "Weton Jawa"]] },
  { title: "Integritas", links: [["/methodology", "Metodologi"], ["/methodology#labels", "Label pernyataan"], ["/methodology#research", "Kebijakan riset"], ["/privacy", "Privasi"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 px-3 pb-24 md:pb-6">
      <div className="glass mx-auto max-w-6xl rounded-3xl border">
        <div className="grid gap-10 px-6 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-10">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-muted">Platform riset untuk tradisi kelahiran yang terdokumentasi — perhitungan yang bisa diaudit, tafsiran yang bisa ditelusuri.</p>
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
          Tafsiran simbolis adalah materi budaya, bukan temuan ilmiah atau ramalan. Bukan nasihat medis, keuangan, hukum, maupun psikologis. © {new Date().getFullYear()} Birth Intelligence.
        </p>
      </div>
    </footer>
  );
}
