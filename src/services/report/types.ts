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

export const SECTION_DEFS: { key: string; title: string; en: string }[] = [
  { key: "conclusion", title: "Kesimpulan & Gambaran Karakter", en: "Conclusion & Character Portrait" },
  { key: "executive_summary", title: "Ringkasan Eksekutif", en: "Executive Summary" },
  { key: "birth_data", title: "Ikhtisar Data Kelahiran", en: "Birth Data Overview" },
  { key: "core_identity", title: "Tema Identitas Inti", en: "Core Identity Themes" },
  { key: "personality", title: "Simbolisme Kepribadian", en: "Personality Symbolism" },
  { key: "emotional", title: "Dunia Emosi & Batin", en: "Emotional and Inner World" },
  { key: "career", title: "Karier & Arah Profesional", en: "Career and Professional Direction" },
  { key: "finance", title: "Keuangan & Pengelolaan Sumber Daya", en: "Finance and Resource Management" },
  { key: "relationships", title: "Hubungan & Kemitraan", en: "Relationships and Partnership" },
  { key: "family_social", title: "Keluarga & Relasi Sosial", en: "Family and Social Relationships" },
  { key: "spiritual", title: "Tema Spiritual & Filosofis", en: "Spiritual and Philosophical Themes" },
  { key: "strengths_challenges", title: "Kekuatan & Tantangan", en: "Strengths and Challenges" },
  { key: "personal_development", title: "Pengembangan Diri", en: "Personal Development" },
  { key: "yearly_cycles", title: "Siklus Tahunan", en: "Yearly Cycles" },
  { key: "cross_system", title: "Perbandingan Antar-Sistem", en: "Cross-System Comparison" },
  { key: "contradictions", title: "Perbedaan Antar-Sistem", en: "Differences Between Systems" },
  { key: "limitations", title: "Batasan Riset", en: "Research Limitations" },
  { key: "references", title: "Referensi & Metodologi", en: "References and Methodologies" },
];

export const DISCLAIMER =
  "Laporan ini menggabungkan perhitungan astronomis dan kalender dengan tafsiran simbolis dari tradisi yang disebutkan. Tafsiran simbolis adalah materi budaya dan sejarah, bukan temuan ilmiah atau ramalan. Isi laporan ini bukan nasihat medis, keuangan, hukum, atau psikologis.";

export const DISCLAIMER_EN =
  "This report combines astronomical and calendrical calculations with symbolic interpretations from named traditions. Symbolic interpretations are cultural and historical material, not scientific findings or predictions. Nothing in this report is medical, financial, legal or psychological advice.";

export const sectionTitle = (d: { title: string; en: string }, lang: "id" | "en") => (lang === "en" ? d.en : d.title);
export const disclaimerFor = (lang: "id" | "en") => (lang === "en" ? DISCLAIMER_EN : DISCLAIMER);
