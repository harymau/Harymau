import { SectionHeading } from "@/components/ui/misc";
import { NewProfileClient } from "@/components/dashboard/clients";
import { workspace } from "@/lib/data/workspace";

export default async function NewProfile() {
  const ws = await workspace();
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Onboarding" title="New birth profile" description="We never assume missing data. Every field explains why it is needed; systems that cannot be calculated from what you provide are disabled, not guessed." />
      <NewProfileClient demo={ws.mode === "demo"} />
    </div>
  );
}
