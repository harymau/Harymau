import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { CalculatorClient } from "./calculator-client";

export const metadata: Metadata = { title: "Free calculator" };

export default function CalculatorPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Free calculator" title="Calculate every supported system" description="Runs the full deterministic engine on the server. Nothing is stored — share the result as an image, or sign in to save profiles and generate researched reports." />
      <CalculatorClient />
    </main>
  );
}
