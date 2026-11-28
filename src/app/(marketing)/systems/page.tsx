import Link from "next/link";
import type { Metadata } from "next";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";
import { SectionHeading } from "@/components/ui/misc";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Clock, MapPin, User } from "lucide-react";

export const metadata: Metadata = { title: "Systems" };

export default function SystemsPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Catalogue" title="Supported systems & methodologies" description="Each system is an independent, versioned module with explicit input requirements, conventions, formulas, tests and references. Status reflects validation, not popularity." />
      <div className="grid gap-4 md:grid-cols-2">
        {SYSTEMS.map((s) => (
          <Link key={s.id} href={`/systems/${s.id}`} className="group rounded-xl border border-line bg-white/70 p-5 transition hover:border-gold/60 hover:shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{s.family}</p>
                <h2 className="mt-1 font-serif text-xl group-hover:text-navy">{s.name}</h2>
              </div>
              <StatusBadge status={s.version.startsWith("0.") || s.id === "nine-star-ki" ? "partial" : "available"} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{s.methodology.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge className="border-line text-ink-2">v{s.version}</Badge>
              {s.requires.time && <Badge className="border-sky-200 text-sky-800"><Clock className="h-3 w-3" /> needs birth time</Badge>}
              {s.requires.sex && <Badge className="border-sky-200 text-sky-800"><User className="h-3 w-3" /> traditional sex-based formula</Badge>}
              {s.optional?.location && <Badge className="border-line text-muted"><MapPin className="h-3 w-3" /> coordinates for houses</Badge>}
            </div>
          </Link>
        ))}
      </div>
      <div>
        <h2 className="mb-4 font-serif text-2xl">Catalogued, not yet calculated</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {FUTURE_SYSTEMS.map((s) => (
            <div key={s.id} className="rounded-xl border border-dashed border-line p-5">
              <div className="flex items-center justify-between gap-3"><h3 className="font-serif text-lg">{s.name}</h3><StatusBadge status={s.status} /></div>
              <p className="mt-2 text-sm text-muted">{s.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
