import { notFound } from "next/navigation";
import { loadProfile } from "@/lib/data/workspace";
import { SectionHeading } from "@/components/ui/misc";
import { EditProfileClient } from "@/components/dashboard/clients";
import { formToValues } from "@/lib/data/form-values";
import { getT } from "@/i18n/server";

export default async function EditProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ws, profile } = await loadProfile(id);
  const { t } = await getT();
  if (!profile) notFound();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow={t("Ubah profil", "Edit profile")} title={profile.label} description={t("Menyimpan akan membuat perhitungan baru; perhitungan dan laporan lama tetap memakai input asalnya.", "Saving creates a new calculation; earlier calculations and reports keep their original input.")} />
      <EditProfileClient id={id} initial={formToValues(profile.form)} demo={ws.mode === "demo"} />
    </div>
  );
}
