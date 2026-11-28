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
  premium: boolean;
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

export const SECTION_DEFS: { key: string; title: string; premium: boolean }[] = [
  { key: "executive_summary", title: "Executive Summary", premium: false },
  { key: "birth_data", title: "Birth Data Overview", premium: false },
  { key: "core_identity", title: "Core Identity Themes", premium: false },
  { key: "personality", title: "Personality Symbolism", premium: true },
  { key: "emotional", title: "Emotional and Inner World", premium: true },
  { key: "career", title: "Career and Professional Direction", premium: true },
  { key: "finance", title: "Finance and Resource Management", premium: true },
  { key: "relationships", title: "Relationships and Partnership", premium: true },
  { key: "family_social", title: "Family and Social Relationships", premium: true },
  { key: "spiritual", title: "Spiritual and Philosophical Themes", premium: true },
  { key: "strengths_challenges", title: "Strengths and Challenges", premium: true },
  { key: "personal_development", title: "Personal Development", premium: true },
  { key: "yearly_cycles", title: "Yearly Cycles", premium: true },
  { key: "cross_system", title: "Cross-System Comparison", premium: true },
  { key: "contradictions", title: "Contradictions Between Systems", premium: true },
  { key: "limitations", title: "Research Limitations", premium: false },
  { key: "references", title: "References and Methodologies", premium: false },
];

export const DISCLAIMER =
  "This report combines astronomical and calendrical calculations with symbolic interpretations from named traditions. Symbolic interpretations are cultural and historical material, not scientific findings or predictions. Nothing in this report is medical, financial, legal or psychological advice.";
