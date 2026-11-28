import Link from "next/link";
import { Plus, MapPin, Clock } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function ProfilesPage() {
  const { profiles } = await loadProfiles();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Workspace" title="Birth profiles" description="Each profile stores the original local time, the IANA zone and coordinates with their source. Editing a profile triggers recalculation." action={<ButtonLink href="/dashboard/profiles/new"><Plus className="h-4 w-4" /> New profile</ButtonLink>} />
      {profiles.length === 0 ? <EmptyState title="No profiles yet" action={<ButtonLink href="/dashboard/profiles/new">Create profile</ButtonLink>} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <Link key={p.id} href={`/dashboard/profiles/${p.id}`} className="group rounded-xl border border-line bg-white/80 p-5 transition hover:border-gold/60 hover:shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-xl group-hover:text-navy">{p.form.preferredName || p.form.fullName}</p>
                  <p className="text-xs text-muted">{p.label}</p>
                </div>
                <Badge className={p.form.timeAccuracy === "exact" ? "border-emerald-200 text-emerald-800" : p.form.timeAccuracy === "estimated" ? "border-amber-200 text-amber-800" : "border-stone-200 text-stone-600"}>time {p.form.timeAccuracy}</Badge>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-ink-2">
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold" />{p.form.date} {p.form.time ?? ""} · {p.form.timezone}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold" />{p.form.formattedAddress || (p.form.latitude != null ? `${p.form.latitude}, ${p.form.longitude}` : "No coordinates")}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
