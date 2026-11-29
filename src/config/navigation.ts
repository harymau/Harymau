type Lang = "id" | "en";
/** Pick the label for the active language. */
export const L = (x: { label: string; en: string }, lang: Lang) => (lang === "en" ? x.en : x.label);

export const MARKETING_NAV = [
  { href: "/calculator", label: "Kalkulator", en: "Calculator" },
  { href: "/systems", label: "Sistem", en: "Systems" },
  { href: "/sample-report", label: "Contoh Laporan", en: "Sample Report" },
  { href: "/methodology", label: "Metodologi", en: "Methodology" },
];

export interface NavItem { href: string; label: string; en: string; icon: string; desc: string; descEn: string; mobile?: boolean }
export interface NavGroup { group: string; groupEn: string; items: NavItem[] }

export const APP_NAV: NavGroup[] = [
  {
    group: "Ruang Kerja",
    groupEn: "Workspace",
    items: [
      { href: "/dashboard", label: "Beranda", en: "Home", icon: "LayoutDashboard", desc: "Ringkasan profil, laporan dan riset", descEn: "Overview of profiles, reports and research", mobile: true },
      { href: "/dashboard/profiles", label: "Profil Kelahiran", en: "Birth Profiles", icon: "Users", desc: "Data kelahiran yang tersimpan", descEn: "Saved birth data", mobile: true },
      { href: "/dashboard/profiles/new", label: "Profil Baru", en: "New Profile", icon: "UserPlus", desc: "Isi data kelahiran", descEn: "Enter birth data", mobile: true },
    ],
  },
  {
    group: "Analisis",
    groupEn: "Analysis",
    items: [
      { href: "/dashboard/reports", label: "Laporan", en: "Reports", icon: "FileText", desc: "Laporan lengkap & kesimpulan", descEn: "Full reports & conclusions", mobile: true },
      { href: "/dashboard/yearly", label: "Siklus Tahunan", en: "Yearly Cycles", icon: "CalendarRange", desc: "Analisis untuk tahun pilihan", descEn: "Analysis for a chosen year" },
      { href: "/dashboard/compare", label: "Bandingkan", en: "Compare", icon: "GitCompare", desc: "Bandingkan sistem & profil", descEn: "Compare systems & profiles" },
    ],
  },
  {
    group: "Riset",
    groupEn: "Research",
    items: [
      { href: "/dashboard/research", label: "Pusat Riset", en: "Research Center", icon: "Library", desc: "Sumber, verifikasi & kesegaran data", descEn: "Sources, verification & freshness" },
      { href: "/dashboard/systems", label: "Sistem & Metode", en: "Systems & Methods", icon: "Layers", desc: "Status dan metodologi", descEn: "Status and methodology" },
    ],
  },
  {
    group: "Akun",
    groupEn: "Account",
    items: [{ href: "/dashboard/settings", label: "Pengaturan", en: "Settings", icon: "Settings", desc: "Preferensi, AI, privasi", descEn: "Preferences, AI, privacy", mobile: true }],
  },
];

export const ADMIN_NAV: NavGroup = {
  group: "Admin",
  groupEn: "Admin",
  items: [
    { href: "/admin", label: "Panel Admin", en: "Admin Panel", icon: "Shield", desc: "Ringkasan sistem & integrasi", descEn: "System & integration overview" },
    { href: "/admin/users", label: "Pengguna", en: "Users", icon: "UserCog", desc: "Daftar pengguna & peran", descEn: "Users & roles" },
    { href: "/admin/sources", label: "Moderasi Sumber", en: "Source Moderation", icon: "Library", desc: "Verifikasi / tolak sumber riset", descEn: "Verify / reject research sources" },
    { href: "/admin/jobs", label: "Proses Laporan", en: "Report Jobs", icon: "Activity", desc: "Pantau, ulangi, batalkan proses", descEn: "Monitor, retry, cancel jobs" },
    { href: "/admin/systems", label: "Registri Sistem", en: "System Registry", icon: "Layers", desc: "Aktif/nonaktifkan sistem", descEn: "Enable/disable systems" },
    { href: "/admin/audit", label: "Log Audit", en: "Audit Log", icon: "ScrollText", desc: "Jejak aktivitas", descEn: "Activity trail" },
  ],
};
