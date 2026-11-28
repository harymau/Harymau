import type { Metadata } from "next";
import { Check, FileLock2 } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Pricing" };

const TIERS = [
  { name: "Free", price: "Rp 0", desc: "Explore every calculation.", cta: ["/calculator", "Open calculator"], features: ["All 14 calculation modules", "Charts, pillars, palaces & BodyGraph", "Methodology and arithmetic for each system", "Save unlimited birth profiles", "Report preview (executive summary, core identity, limitations)", "Preview PDF (watermarked)"] },
  { name: "Full Report PDF", price: "Rp 49.000", per: "per report", highlight: true, desc: "The complete researched report, licensed to you.", cta: ["/dashboard/reports", "Unlock a report"], features: ["All 17 report sections incl. career, finance, relationships, yearly cycles", "Cross-system comparison & contradictions", "AI synthesis with citation checks (when configured)", "AES-256 password-protected PDF", "Copying & editing disabled, printing allowed", "Watermarked with your name and order number", "Re-download any time from Purchases"] },
  { name: "Yearly Cycles PDF", price: "Rp 29.000", per: "per year", desc: "Transits, dasha periods, annual pillar and personal year.", cta: ["/dashboard/yearly", "Choose a year"], features: ["Any year from 1800 to 2200", "Important calculated dates", "Locked, licensed PDF"] },
];

export default function Pricing() {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Pricing" title="Calculations are free. Researched reports are licensed." description="Payments via Midtrans (QRIS, GoPay, OVO, virtual accounts, cards) or Stripe, depending on deployment configuration. Prices include no subscription." />
      <div className="grid gap-6 md:grid-cols-3">
        {TIERS.map((t) => (
          <div key={t.name} className={`flex flex-col rounded-2xl border p-6 ${t.highlight ? "border-gold bg-white shadow-[0_20px_50px_-30px_rgba(168,139,74,0.6)]" : "border-line bg-white/70"}`}>
            {t.highlight && <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-trad"><FileLock2 className="h-3 w-3" /> Locked PDF</span>}
            <h2 className="font-serif text-2xl">{t.name}</h2>
            <p className="mt-1 text-sm text-muted">{t.desc}</p>
            <p className="mt-5 font-serif text-4xl">{t.price}<span className="ml-1 text-sm text-muted">{t.per}</span></p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {t.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}
            </ul>
            <ButtonLink href={t.cta[0]} variant={t.highlight ? "gold" : "outline"} className="mt-6">{t.cta[1]}</ButtonLink>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-muted">PDF permissions are enforced by compliant PDF readers; the per-buyer watermark provides traceability. Reports are symbolic, cultural material — not advice.</p>
    </main>
  );
}
