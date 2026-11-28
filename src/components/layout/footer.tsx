import Link from "next/link";
import { Logo } from "./logo";

const COLS = [
  { title: "Product", links: [["/calculator", "Free calculator"], ["/sample-report", "Sample report"], ["/pricing", "Pricing"], ["/dashboard", "Dashboard"]] },
  { title: "Systems", links: [["/systems/western", "Western astrology"], ["/systems/bazi", "BaZi"], ["/systems/jyotish", "Jyotish"], ["/systems/primbon", "Javanese weton"]] },
  { title: "Integrity", links: [["/methodology", "Methodology"], ["/methodology#labels", "Statement labels"], ["/methodology#research", "Research policy"], ["/privacy", "Privacy"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-paper-2/50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted">A research-oriented platform for documented birth traditions — calculations you can audit, interpretations you can trace.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([h, l]) => <li key={h}><Link className="text-ink-2 hover:text-ink" href={h}>{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted md:px-6">
          Symbolic interpretations are cultural material, not scientific findings or predictions. Not medical, financial, legal or psychological advice. © {new Date().getFullYear()} Birth Intelligence.
        </p>
      </div>
    </footer>
  );
}
