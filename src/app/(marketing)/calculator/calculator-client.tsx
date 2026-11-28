"use client";
import { useState } from "react";
import type { CalculationRun } from "@/modules/core/types";
import { ProfileResults } from "@/components/systems/profile-results";
import { BirthForm, toPayload, type BirthFormValues } from "@/components/forms/birth-form";
import { ShareCardButton } from "@/components/share/share-card";
import { calculateAction } from "./actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Save } from "lucide-react";

export function CalculatorClient() {
  const [values, setValues] = useState<BirthFormValues | undefined>(undefined);
  const [result, setResult] = useState<{ run: CalculationRun; title: string } | null>(null);
  if (result)
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Instant calculation · not saved</p>
            <p className="font-serif text-2xl">{result.title}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setResult(null)}>Edit data</Button>
            {values && <ShareCardButton source={{ input: toPayload(values) }} />}
            <ButtonLink href="/dashboard/profiles/new" variant="outline"><Save className="h-4 w-4" /> Save & generate report</ButtonLink>
          </div>
        </div>
        <ProfileResults run={result.run} />
      </div>
    );
  return (
    <BirthForm
      compact
      initial={values}
      submitLabel="Calculate all systems"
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
