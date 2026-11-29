"use client";
import { useState } from "react";
import type { CalculationRun } from "@/modules/core/types";
import { ProfileResults } from "@/components/systems/profile-results";
import { BirthForm, toPayload, type BirthFormValues } from "@/components/forms/birth-form";
import { ShareCardButton } from "@/components/share/share-card";
import { calculateAction } from "./actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Save } from "lucide-react";
import { useT } from "@/i18n/client";

export function CalculatorClient() {
  const [values, setValues] = useState<BirthFormValues | undefined>(undefined);
  const [result, setResult] = useState<{ run: CalculationRun; title: string } | null>(null);
  const t = useT();
  if (result)
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 glass rounded-3xl border px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">{t("Perhitungan instan · tidak disimpan", "Instant calculation · not saved")}</p>
            <p className="text-2xl font-semibold">{result.title}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setResult(null)}>{t("Ubah data", "Edit data")}</Button>
            <ButtonLink href="/dashboard/profiles/new" variant="outline"><Save className="h-4 w-4" /> {t("Simpan & buat laporan", "Save & create report")}</ButtonLink>
          </div>
        </div>
        <ProfileResults run={result.run} shareAction={values ? <ShareCardButton source={{ input: toPayload(values) }} /> : null} />
      </div>
    );
  return (
    <BirthForm
      compact
      initial={values}
      submitLabel={t("Hitung semua sistem", "Calculate all systems")}
      onSubmit={async (payload, v) => {
        setValues(v);
        const r = await calculateAction(payload);
        if (!r.ok) return r.error;
        setResult({ run: r.run, title: r.title });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  );
}
