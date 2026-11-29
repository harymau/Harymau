export const MARKETING_NAV = [
  { href: "/calculator", label: "Kalkulator" },
  { href: "/systems", label: "Sistem" },
  { href: "/sample-report", label: "Contoh Laporan" },
  { href: "/methodology", label: "Metodologi" },
];

export const APP_NAV: { group: string; items: { href: string; label: string; icon: string; desc: string; mobile?: boolean }[] }[] = [
  {
    group: "Ruang Kerja",
    items: [
      { href: "/dashboard", label: "Beranda", icon: "LayoutDashboard", desc: "Ringkasan profil, laporan dan riset", mobile: true },
      { href: "/dashboard/profiles", label: "Profil Kelahiran", icon: "Users", desc: "Data kelahiran yang tersimpan", mobile: true },
      { href: "/dashboard/profiles/new", label: "Profil Baru", icon: "UserPlus", desc: "Isi data kelahiran", mobile: true },
    ],
  },
  {
    group: "Analisis",
    items: [
      { href: "/dashboard/reports", label: "Laporan", icon: "FileText", desc: "Laporan lengkap & kesimpulan", mobile: true },
      { href: "/dashboard/yearly", label: "Siklus Tahunan", icon: "CalendarRange", desc: "Analisis untuk tahun pilihan" },
      { href: "/dashboard/compare", label: "Bandingkan", icon: "GitCompare", desc: "Bandingkan sistem & profil" },
    ],
  },
  {
    group: "Riset",
    items: [
      { href: "/dashboard/research", label: "Pusat Riset", icon: "Library", desc: "Sumber, verifikasi & kesegaran data" },
      { href: "/dashboard/systems", label: "Sistem & Metode", icon: "Layers", desc: "Status dan metodologi" },
    ],
  },
  {
    group: "Akun",
    items: [{ href: "/dashboard/settings", label: "Pengaturan", icon: "Settings", desc: "Preferensi, AI, privasi", mobile: true }],
  },
];

export const ADMIN_NAV = {
  group: "Admin",
  items: [
    { href: "/admin", label: "Panel Admin", icon: "Shield", desc: "Ringkasan sistem & integrasi" },
    { href: "/admin/users", label: "Pengguna", icon: "UserCog", desc: "Daftar pengguna & peran" },
    { href: "/admin/sources", label: "Moderasi Sumber", icon: "Library", desc: "Verifikasi / tolak sumber riset" },
    { href: "/admin/jobs", label: "Proses Laporan", icon: "Activity", desc: "Pantau, ulangi, batalkan proses" },
    { href: "/admin/systems", label: "Registri Sistem", icon: "Layers", desc: "Aktif/nonaktifkan sistem" },
    { href: "/admin/audit", label: "Log Audit", icon: "ScrollText", desc: "Jejak aktivitas" },
  ],
};
