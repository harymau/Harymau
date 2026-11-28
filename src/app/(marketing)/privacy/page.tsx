import { SectionHeading } from "@/components/ui/misc";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-ink-2 md:px-6">
      <SectionHeading eyebrow="Privacy" title="Your birth data stays yours" />
      <ul className="list-disc space-y-3 pl-5">
        <li>Birth profiles, calculations and reports are private by default and protected by PostgreSQL row-level security: only your account can read them.</li>
        <li>The free calculator does not store anything.</li>
        <li>Sensitive attributes are never inferred from your name or birthplace. Sex is optional and used only by methods whose traditional formula requires it.</li>
        <li>When AI interpretation is enabled, calculated results (not your account details) are sent to the AI provider you select. Search queries contain system names and sign/element terms, not your name.</li>
        <li>You can edit or delete profiles at any time, and delete your account (including all reports) from Settings.</li>
        <li>Share images are generated on demand and not stored. Birth date, time and city appear on an image only if you switch that option on.</li>
        <li>API keys and service credentials are kept server-side and never sent to your browser.</li>
      </ul>
    </main>
  );
}
