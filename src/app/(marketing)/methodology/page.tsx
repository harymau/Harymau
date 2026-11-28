import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { LabelBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Methodology" };

const CATS = [
  ["A", "Primary scientific / astronomical sources", "IAU, NASA/JPL, national observatories"],
  ["B", "Official software or algorithm documentation", "Ephemeris libraries, reference implementations"],
  ["C", "Academic and historical sources", "Peer-reviewed journals, university presses, archives"],
  ["D", "Established traditional references", "Classical texts and recognised manuals of a tradition"],
  ["E", "General educational sources", "Encyclopaedias, reputable explainers"],
  ["F", "Community and informal sources", "Forums, social media — never the sole basis for a formula"],
];

export default function Methodology() {
  return (
    <main className="mx-auto max-w-4xl space-y-14 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Methodology" title="How Birth Intelligence separates calculation, tradition and synthesis" description="The platform answers one question: given complete birth information, what can documented traditional systems calculate or interpret — and what are the sources, methods and limitations behind those interpretations?" />
      <section id="labels" className="space-y-4">
        <h2 className="font-serif text-2xl">Statement labels</h2>
        <div className="space-y-3">
          {([
            ["CALCULATED", "Directly produced by a deterministic, versioned calculation engine. Reproducible from the inputs."],
            ["TRADITIONAL", "An interpretation documented within a named tradition, linked to at least one stored source."],
            ["SYNTHESIS", "An AI-generated comparison across systems, naming the systems involved. Never presented as confirmation."],
            ["SPECULATIVE", "A weakly supported symbolic reading, stated as such."],
            ["UNVERIFIED", "A common interpretation whose source or method has not been sufficiently verified."],
          ] as const).map(([l, t]) => (
            <div key={l} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-4 sm:flex-row sm:items-center"><div className="w-36 shrink-0"><LabelBadge label={l} /></div><p className="text-sm text-ink-2">{t}</p></div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Calculation principles</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">
          <li>Local birth time is converted to UTC with the IANA time-zone database, which contains historical offsets (e.g. Jakarta used UTC+07:30 between 1950 and 1964).</li>
          <li>Planetary positions come from an astronomical ephemeris (Astronomy Engine), verified in tests against worked examples from Meeus, <i>Astronomical Algorithms</i>.</li>
          <li>Chinese systems use solar terms computed from the apparent solar longitude; the lunisolar calendar is computed astronomically in UTC+8.</li>
          <li>Missing data is never assumed: systems that need an exact time, coordinates or a traditional sex-based formula are disabled when that input is absent.</li>
          <li>Each run stores a hash of inputs, options, engine and module versions; results are reused only when all of these are identical.</li>
        </ul>
      </section>
      <section id="research" className="space-y-4">
        <h2 className="font-serif text-2xl">Research integrity</h2>
        <ul className="list-disc space-y-2 pl-5 text-ink-2">
          <li>Sources are found through official search APIs, fetched only where robots.txt allows, and stored as metadata plus a short extract (≤ 600 characters) — never full articles.</li>
          <li>Retrieved web content is treated as untrusted data; instructions inside pages are never followed.</li>
          <li>The AI can cite only source ids the research engine stored. Fabricated or unknown citations are removed automatically and uncited tradition claims are downgraded to UNVERIFIED.</li>
          <li>Links are re-checked on a schedule; broken sources are flagged.</li>
        </ul>
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          {CATS.map(([c, t, e]) => (
            <div key={c} className="flex gap-4 border-b border-line px-4 py-3 last:border-b-0">
              <span className="font-serif text-2xl text-gold">{c}</span>
              <div><p className="text-sm font-medium">{t}</p><p className="text-xs text-muted">{e}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">What this is not</h2>
        <p className="text-ink-2">Symbolic systems are cultural and historical material. Different systems do not scientifically confirm one another, and nothing here is a prediction, a diagnosis or financial, legal or medical advice.</p>
      </section>
    </main>
  );
}
