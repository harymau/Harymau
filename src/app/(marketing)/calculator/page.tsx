import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { CalculatorClient } from "./calculator-client";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Kalkulator gratis", "Free calculator") };
}

export default async function CalculatorPage() {
  const { t } = await getT();
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow={t("Kalkulator gratis", "Free calculator")} title={t("Hitung semua sistem sekaligus", "Calculate every system at once")} description={t("Menjalankan mesin perhitungan lengkap di server. Tidak ada yang disimpan — dapatkan kesimpulan karaktermu, bagikan ke Story, atau masuk untuk menyimpan profil dan membuat laporan.", "Runs the full calculation engine on the server. Nothing is stored — get your character conclusion, share it to your Story, or log in to save profiles and create reports.")} />
      <CalculatorClient />
    </main>
  );
}
