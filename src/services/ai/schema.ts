import { z } from "zod";
import type { ReportSection, ReportStatement } from "@/services/report/types";

export const aiStatementSchema = z.object({
  text: z.string().min(1).max(1200),
  label: z.enum(["TRADITIONAL", "SYNTHESIS", "SPECULATIVE", "UNVERIFIED"]),
  systems: z.array(z.string()).max(8),
  citations: z.array(z.string()).max(8),
});
export const aiDraftSchema = z.object({
  sections: z.array(z.object({ key: z.string(), statements: z.array(aiStatementSchema).max(12) })).max(20),
});
export type AIDraft = z.infer<typeof aiDraftSchema>;

/**
 * Enforces research integrity on model output:
 * - unknown citation ids and system ids are removed (no fabricated references);
 * - TRADITIONAL claims without a remaining citation are downgraded to UNVERIFIED;
 * - the model can never emit CALCULATED (only the engine can);
 * - unknown section keys are dropped.
 */
export function validateDraft(
  draft: unknown,
  allowed: { citations: Set<string>; systems: Set<string>; sections: Set<string> },
): { sections: Pick<ReportSection, "key" | "statements">[]; issues: string[] } {
  const issues: string[] = [];
  const parsed = aiDraftSchema.safeParse(draft);
  if (!parsed.success) return { sections: [], issues: ["AI output failed schema validation: " + parsed.error.issues.slice(0, 3).map((i) => i.message).join("; ")] };
  const sections = parsed.data.sections
    .filter((s) => {
      const keep = allowed.sections.has(s.key);
      if (!keep) issues.push(`Dropped unknown section "${s.key}"`);
      return keep;
    })
    .map((s) => ({
      key: s.key,
      statements: s.statements.map((st): ReportStatement => {
        const citations = st.citations.filter((c) => allowed.citations.has(c));
        if (citations.length !== st.citations.length) issues.push(`Removed ${st.citations.length - citations.length} unknown citation id(s) in ${s.key}`);
        const systems = st.systems.filter((x) => allowed.systems.has(x));
        let label: ReportStatement["label"] = st.label;
        if (label === "TRADITIONAL" && !citations.some((c) => c.startsWith("source:"))) {
          label = "UNVERIFIED";
          issues.push(`Downgraded an uncited TRADITIONAL claim to UNVERIFIED in ${s.key}`);
        }
        return { text: st.text, label, systems, citations };
      }),
    }));
  return { sections, issues };
}
