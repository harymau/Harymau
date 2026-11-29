import { notFound } from "next/navigation";
import { CalendarRange, FileText, GitCompare, Pencil } from "lucide-react";
import { loadProfile } from "@/lib/data/workspace";
import { getOrCreateRun, userCalcOptions } from "@/lib/data/profiles";
import { toBirthInput } from "@/lib/validation/birth";
import { calculateAll } from "@/modules/engine";
import { ProfileResults } from "@/components/systems/profile-results";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShareCardButton } from "@/components/share/share-card";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ws, profile } = await loadProfile(id);
  if (!profile) notFound();
  let run, reused = false;
  if (ws.mode === "live") {
    const r = await getOrCreateRun(profile, await userCalcOptions());
    run = r.run;
    reused = r.reused;
  } else run = calculateAll(toBirthInput(profile.form));
  const f = profile.form;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Profil kelahiran</p>
          <h1 className="text-4xl font-semibold">{f.preferredName || f.fullName}</h1>
          <p className="mt-1 text-sm text-muted">{f.fullName} · {f.date} {f.time ?? "(jam tidak diketahui)"} · {f.timezone} · {f.formattedAddress || "tanpa lokasi"}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge className="border-white/15 text-ink-2">mesin v{run.engineVersion}</Badge>
            <Badge className="border-white/15 font-mono text-ink-2">hash {run.inputHash.slice(0, 10)}</Badge>
            {ws.mode === "live" && <Badge className="border-white/15 text-ink-2">{reused ? "memakai hasil tersimpan" : "perhitungan baru disimpan"}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/dashboard/profiles/${id}/edit`} variant="outline" size="sm"><Pencil className="h-3.5 w-3.5" /> Ubah</ButtonLink>
          <ButtonLink href={`/dashboard/yearly?profile=${id}`} variant="outline" size="sm"><CalendarRange className="h-3.5 w-3.5" /> Tahunan</ButtonLink>
          <ButtonLink href={`/dashboard/compare?profiles=${id}`} variant="outline" size="sm"><GitCompare className="h-3.5 w-3.5" /> Bandingkan</ButtonLink>
          <ButtonLink href={`/dashboard/reports?profile=${id}`} size="sm"><FileText className="h-3.5 w-3.5" /> Buat laporan</ButtonLink>
        </div>
      </div>
      <ProfileResults run={run} shareAction={<ShareCardButton source={{ profileId: id }} />} />
    </div>
  );
}
