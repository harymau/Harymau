import Link from "next/link";
import type { Metadata } from "next";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";
import { SectionHeading } from "@/components/ui/misc";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Clock, MapPin, User } from "lucide-react";

export const metadata: Metadata = { title: "Sistem" };

export default function SystemsPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Katalog" title="Sistem & metodologi yang didukung" description="Setiap sistem adalah modul mandiri berversi dengan kebutuhan input, konvensi, rumus, pengujian dan referensi yang jelas. Status mencerminkan validasi, bukan popularitas." />
      <div className="grid gap-4 md:grid-cols-2">
        {SYSTEMS.map((s) => (
          <Link key={s.id} href={`/systems/${s.id}`} className="group glass rounded-3xl border p-5 transition hover:border-violet-400/50 hover:shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{s.family}</p>
                <h2 className="mt-1 text-xl font-semibold group-hover:text-white">{s.name}</h2>
              </div>
              <StatusBadge status={s.version.startsWith("0.") || s.id === "nine-star-ki" ? "partial" : "available"} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{s.methodology.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge className="border-line text-ink-2">v{s.version}</Badge>
              {s.requires.time && <Badge className="border-sky-400/30 text-sky-300"><Clock className="h-3 w-3" /> butuh jam lahir</Badge>}
              {s.requires.sex && <Badge className="border-sky-400/30 text-sky-300"><User className="h-3 w-3" /> rumus tradisional berbasis jenis kelamin</Badge>}
              {s.optional?.location && <Badge className="border-line text-muted"><MapPin className="h-3 w-3" /> koordinat untuk rumah</Badge>}
            </div>
          </Link>
        ))}
      </div>
      <div>
        <h2 className="mb-4 text-2xl font-semibold">Dalam katalog, belum dihitung</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {FUTURE_SYSTEMS.map((s) => (
            <div key={s.id} className="rounded-xl border border-dashed border-line p-5">
              <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">{s.name}</h3><StatusBadge status={s.status} /></div>
              <p className="mt-2 text-sm text-muted">{s.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
