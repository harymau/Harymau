import { SectionHeading } from "@/components/ui/misc";
import { NewProfileClient } from "@/components/dashboard/clients";
import { workspace } from "@/lib/data/workspace";
import { getT } from "@/i18n/server";

export default async function NewProfile() {
  const ws = await workspace();
  const { t } = await getT();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Data kelahiran", "Birth data")} title={t("Profil kelahiran baru", "New birth profile")} description={t("Kami tidak pernah mengasumsikan data yang kosong. Setiap kolom menjelaskan alasannya; sistem yang tidak bisa dihitung dari datamu dinonaktifkan, bukan ditebak.", "We never assume missing data. Every field explains why it is needed; systems that cannot be calculated from your data are disabled, not guessed.")} />
      <NewProfileClient demo={ws.mode === "demo"} />
    </div>
  );
}
