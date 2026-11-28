import type { StatementLabel } from "@/modules/core/types";

export interface ReportStatement {
  text: string;
  label: StatementLabel;
  /** systemIds this statement is derived from */
  systems: string[];
  /** citation ids from Report.citations */
  citations: string[];
}

export interface ReportSection {
  key: string;
  title: string;
  statements: ReportStatement[];
  table?: { columns: string[]; rows: (string | number)[][] };
}

export interface ReportCitation {
  id: string;
  kind: "methodology" | "source";
  label: string;
  url?: string;
  systemId?: string;
  verification: "documented" | "pending" | "verified" | "unverified";
}

export interface Report {
  title: string;
  subject: string;
  generatedAt: string;
  engineVersion: string;
  inputHash: string;
  language: "en" | "id";
  ai: { provider: string; model: string } | null;
  sections: ReportSection[];
  citations: ReportCitation[];
  disclaimer: string;
}

export const SECTION_DEFS: { key: string; title: string }[] = [
  { key: "executive_summary", title: "Executive Summary" },
  { key: "birth_data", title: "Birth Data Overview" },
  { key: "core_identity", title: "Core Identity Themes" },
  { key: "personality", title: "Personality Symbolism" },
  { key: "emotional", title: "Emotional and Inner World" },
  { key: "career", title: "Career and Professional Direction" },
  { key: "finance", title: "Finance and Resource Management" },
  { key: "relationships", title: "Relationships and Partnership" },
  { key: "family_social", title: "Family and Social Relationships" },
  { key: "spiritual", title: "Spiritual and Philosophical Themes" },
  { key: "strengths_challenges", title: "Strengths and Challenges" },
  { key: "personal_development", title: "Personal Development" },
  { key: "yearly_cycles", title: "Yearly Cycles" },
  { key: "cross_system", title: "Cross-System Comparison" },
  { key: "contradictions", title: "Contradictions Between Systems" },
  { key: "limitations", title: "Research Limitations" },
  { key: "references", title: "References and Methodologies" },
];

export const DISCLAIMER =
  "This report combines astronomical and calendrical calculations with symbolic interpretations from named traditions. Symbolic interpretations are cultural and historical material, not scientific findings or predictions. Nothing in this report is medical, financial, legal or psychological advice.";
