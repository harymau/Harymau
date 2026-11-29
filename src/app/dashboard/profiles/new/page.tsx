import { SectionHeading } from "@/components/ui/misc";
import { NewProfileClient } from "@/components/dashboard/clients";
import { workspace } from "@/lib/data/workspace";

export default async function NewProfile() {
  const ws = await workspace();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Data kelahiran" title="Profil kelahiran baru" description="Kami tidak pernah mengasumsikan data yang kosong. Setiap kolom menjelaskan alasannya; sistem yang tidak bisa dihitung dari datamu dinonaktifkan, bukan ditebak." />
      <NewProfileClient demo={ws.mode === "demo"} />
    </div>
  );
}
