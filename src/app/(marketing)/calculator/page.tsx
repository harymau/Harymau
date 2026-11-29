import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/misc";
import { CalculatorClient } from "./calculator-client";

export const metadata: Metadata = { title: "Kalkulator gratis" };

export default function CalculatorPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
      <SectionHeading eyebrow="Kalkulator gratis" title="Hitung semua sistem sekaligus" description="Menjalankan mesin perhitungan lengkap di server. Tidak ada yang disimpan — dapatkan kesimpulan karaktermu, bagikan ke Story, atau masuk untuk menyimpan profil dan membuat laporan." />
      <CalculatorClient />
    </main>
  );
}
