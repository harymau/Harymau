import Link from "next/link";
import { ArrowRight, BookMarked, Calculator, Library, ScanSearch, ShieldCheck, Share2, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { LabelBadge, StatusBadge } from "@/components/ui/badge";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";
import { calculateAll } from "@/modules/engine";
import { DEMO_PROFILES } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { WesternWheel } from "@/components/charts/western-wheel";
import type { WesternData } from "@/modules/astrology-western";
import type { SystemStatus } from "@/modules/core/types";

export const revalidate = 86400;

const STEPS = [
  { icon: Calculator, title: "Deterministic calculation", text: "Ephemeris-based astronomy, solar terms, lunisolar calendars and documented formulas. Versioned and unit-tested; no AI is ever asked to compute a position." },
  { icon: ScanSearch, title: "Online research", text: "Search providers find methodology and interpretation sources, which are fetched politely (robots.txt), classified A–F and stored with short extracts only." },
  { icon: ShieldCheck, title: "Verification", text: "Broken links, duplicates and community-only sources are detected. Claims without a traceable source stay UNVERIFIED." },
  { icon: Sparkles, title: "AI synthesis", text: "Claude, Gemini or OpenAI writes cross-system comparisons from the calculated facts — every statement labelled and citation-checked." },
  { icon: Share2, title: "Share as image", text: "Turn your profile into a PNG card sized for Instagram Stories, feed posts or link previews — birth details hidden unless you choose to show them." },
];

export default function Landing() {
  const sample = DEMO_PROFILES[0];
  const run = calculateAll(toBirthInput(sample.form), { targetYear: 2026 });
  const western = run.results.find((r) => r.systemId === "western")!.data as WesternData;
  const families = Array.from(new Set(SYSTEMS.map((s) => s.family)));

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#efe5cc_0%,transparent_55%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-[1.1fr_1fr] md:px-6 md:py-24">
          <div className="space-y-7 animate-in">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Personal birth intelligence platform</p>
            <h1 className="font-serif text-4xl leading-[1.08] text-ink md:text-6xl">
              Your birth data.<br />Multiple traditions.<br /><span className="italic text-gold">One intelligent profile.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-ink-2">
              {SYSTEMS.length} documented systems — from tropical and sidereal astrology to BaZi, Zi Wei Dou Shu, Javanese weton and the Maya calendar — calculated deterministically, connected to their sources, and explained without pretending symbolism is science.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/calculator" size="lg">Try the free calculator <ArrowRight className="h-4 w-4" /></ButtonLink>
              <ButtonLink href="/sample-report" size="lg" variant="outline">See a sample report</ButtonLink>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {(["CALCULATED", "TRADITIONAL", "SYNTHESIS", "SPECULATIVE", "UNVERIFIED"] as const).map((l) => <LabelBadge key={l} label={l} />)}
            </div>
          </div>
          <div className="relative">
            <div className="rounded-2xl border border-line bg-white/80 p-5 shadow-[0_20px_60px_-30px_rgba(20,33,61,0.35)]">
              <div className="mb-3 flex items-center justify-between text-xs text-muted">
                <span>Live calculation · fictional sample profile</span>
                <span className="font-mono">{run.context.utcISO.slice(0, 16).replace("T", " ")} UTC</span>
              </div>
              <div className="flex justify-center"><WesternWheel data={western} size={380} /></div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                {run.results.filter((r) => ["bazi", "jyotish", "primbon", "numerology"].includes(r.systemId)).map((r) => (
                  <div key={r.systemId} className="rounded-lg border border-line bg-paper px-3 py-2">
                    <p className="font-medium text-ink">{r.name.split(" (")[0]}</p>
                    <p className="truncate text-muted">{r.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Principles strip */}
      <section className="border-b border-line bg-navy text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-4 md:px-6">
          {[
            ["0", "LLM-computed positions"],
            [`${SYSTEMS.length}`, "calculation modules, each versioned"],
            ["A–F", "source quality classification"],
            ["100%", "free — reports and share images"],
          ].map(([n, t]) => (
            <div key={t}>
              <p className="font-serif text-3xl text-gold">{n}</p>
              <p className="text-sm text-[#c3cad8]">{t}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Systems */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Supported systems</p>
            <h2 className="mt-2 font-serif text-3xl md:text-4xl">Every system, with its status stated honestly</h2>
          </div>
          <Link href="/systems" className="text-sm text-calc hover:underline">Full catalogue & methodology →</Link>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {families.map((f) => (
            <div key={f}>
              <p className="mb-3 border-b border-line pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{f}</p>
              <ul className="space-y-2">
                {SYSTEMS.filter((s) => s.family === f).map((s) => {
                  const st = (run.results.find((r) => r.systemId === s.id)?.status ?? "available") as SystemStatus;
                  return (
                    <li key={s.id}>
                      <Link href={`/systems/${s.id}`} className="group flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-white">
                        <span className="text-sm text-ink group-hover:text-navy">{s.name}</span>
                        <StatusBadge status={s.version.startsWith("0.") ? "partial" : st === "requires_data" ? "available" : st} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div>
            <p className="mb-3 border-b border-line pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">In research</p>
            <ul className="space-y-2">
              {FUTURE_SYSTEMS.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-2 py-1.5 text-sm text-muted">
                  {s.name} <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-white/60">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">How it works</p>
          <h2 className="mt-2 max-w-2xl font-serif text-3xl md:text-4xl">From birth certificate to a traceable, multi-system profile</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative rounded-xl border border-line bg-paper p-5">
                <span className="absolute right-4 top-4 font-serif text-3xl text-gold/30">{i + 1}</span>
                <s.icon className="h-6 w-6 text-gold" />
                <h3 className="mt-4 font-serif text-lg">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Distinctions */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2 md:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">What we will not do</p>
          <h2 className="mt-2 font-serif text-3xl">Research-oriented. Not a horoscope site.</h2>
          <ul className="mt-6 space-y-4 text-sm leading-relaxed text-ink-2">
            <li className="flex gap-3"><BookMarked className="h-5 w-5 shrink-0 text-gold" />No silent assumptions: unknown birth times disable the systems that need them; sex is never inferred from a name.</li>
            <li className="flex gap-3"><Library className="h-5 w-5 shrink-0 text-gold" />No fabricated citations: the AI may only cite sources the research engine actually stored; uncited tradition claims are downgraded.</li>
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-gold" />No predictions dressed up as facts, and no medical, financial or legal advice.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Example — contradictions are shown, not hidden</p>
          <div className="mt-4 space-y-4 text-sm">
            <div><LabelBadge label="CALCULATED" /><p className="mt-1.5">Tropical Sun {western.points[0].sign} vs sidereal Sun {(run.results.find((r) => r.systemId === "jyotish")!.data as { grahas: { sign: string }[] }).grahas[0].sign}: the difference is the ayanamsa, a definitional choice — not a disagreement about the sky.</p></div>
            <div><LabelBadge label="SYNTHESIS" /><p className="mt-1.5 text-ink-2">Cross-system comparisons are written by AI from calculated facts and always name the systems involved.</p></div>
            <div><LabelBadge label="UNVERIFIED" /><p className="mt-1.5 text-ink-2">Common keywords without a verified source are labelled as such until research links one.</p></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-navy px-8 py-12 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-3xl">Start with the free calculator.</h2>
            <p className="mt-2 text-[#c3cad8]">Save profiles, generate researched reports and share your profile as an image — all free.</p>
          </div>
          <div className="flex gap-3">
            <ButtonLink href="/calculator" variant="gold" size="lg">Calculate now</ButtonLink>
            <ButtonLink href="/sample-report" variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white/10">Sample report</ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
