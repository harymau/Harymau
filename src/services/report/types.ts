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
  { key: "conclusion", title: "Kesimpulan & Gambaran Karakter" },
  { key: "executive_summary", title: "Ringkasan Eksekutif" },
  { key: "birth_data", title: "Ikhtisar Data Kelahiran" },
  { key: "core_identity", title: "Tema Identitas Inti" },
  { key: "personality", title: "Simbolisme Kepribadian" },
  { key: "emotional", title: "Dunia Emosi & Batin" },
  { key: "career", title: "Karier & Arah Profesional" },
  { key: "finance", title: "Keuangan & Pengelolaan Sumber Daya" },
  { key: "relationships", title: "Hubungan & Kemitraan" },
  { key: "family_social", title: "Keluarga & Relasi Sosial" },
  { key: "spiritual", title: "Tema Spiritual & Filosofis" },
  { key: "strengths_challenges", title: "Kekuatan & Tantangan" },
  { key: "personal_development", title: "Pengembangan Diri" },
  { key: "yearly_cycles", title: "Siklus Tahunan" },
  { key: "cross_system", title: "Perbandingan Antar-Sistem" },
  { key: "contradictions", title: "Perbedaan Antar-Sistem" },
  { key: "limitations", title: "Batasan Riset" },
  { key: "references", title: "Referensi & Metodologi" },
];

export const DISCLAIMER =
  "Laporan ini menggabungkan perhitungan astronomis dan kalender dengan tafsiran simbolis dari tradisi yang disebutkan. Tafsiran simbolis adalah materi budaya dan sejarah, bukan temuan ilmiah atau ramalan. Isi laporan ini bukan nasihat medis, keuangan, hukum, atau psikologis.";
