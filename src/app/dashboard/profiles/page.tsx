import Link from "next/link";
import { Plus, MapPin, Clock } from "lucide-react";
import { loadProfiles } from "@/lib/data/workspace";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { characterProfile } from "@/services/character";
import { SectionHeading, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ACC: Record<string, [string, string]> = {
  exact: ["jam pasti", "border-emerald-400/30 text-emerald-300"],
  estimated: ["jam perkiraan", "border-amber-400/30 text-amber-300"],
  unknown: ["jam tidak diketahui", "border-white/15 text-zinc-400"],
};

export default async function ProfilesPage() {
  const { profiles } = await loadProfiles();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Ruang kerja" title="Profil kelahiran" description="Setiap profil menyimpan jam lokal asli, zona waktu IANA, dan koordinat beserta sumbernya. Mengubah profil memicu perhitungan ulang." action={<ButtonLink href="/dashboard/profiles/new"><Plus className="h-4 w-4" /> Profil baru</ButtonLink>} />
      {profiles.length === 0 ? <EmptyState title="Belum ada profil" action={<ButtonLink href="/dashboard/profiles/new">Buat profil</ButtonLink>} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => {
            const ch = characterProfile(calculateAll(toBirthInput(p.form)));
            return (
              <Link key={p.id} href={`/dashboard/profiles/${p.id}`} className="glass group rounded-3xl border p-5 transition hover:border-violet-400/50">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xl font-semibold">{p.form.preferredName || p.form.fullName}</p>
                    <p className="text-xs text-muted">{p.label}</p>
                  </div>
                  <Badge className={ACC[p.form.timeAccuracy][1]}>{ACC[p.form.timeAccuracy][0]}</Badge>
                </div>
                <p className="mt-3 text-sm font-medium text-iridescent">{ch.archetype}</p>
                <div className="mt-3 space-y-1.5 text-sm text-ink-2">
                  <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-violet-300" />{p.form.date} {p.form.time ?? ""} · {p.form.timezone}</p>
                  <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-violet-300" />{p.form.formattedAddress || (p.form.latitude != null ? `${p.form.latitude}, ${p.form.longitude}` : "Tanpa koordinat")}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
