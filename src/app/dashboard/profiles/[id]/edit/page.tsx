import { notFound } from "next/navigation";
import { loadProfile } from "@/lib/data/workspace";
import { SectionHeading } from "@/components/ui/misc";
import { EditProfileClient } from "@/components/dashboard/clients";
import { formToValues } from "@/lib/data/form-values";

export default async function EditProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ws, profile } = await loadProfile(id);
  if (!profile) notFound();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Edit profile" title={profile.label} description="Saving creates a new calculation run; previous runs and reports keep the inputs they were made from." />
      <EditProfileClient id={id} initial={formToValues(profile.form)} demo={ws.mode === "demo"} />
    </div>
  );
}
