import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Birth Intelligence — Data Kelahiranmu. Banyak Tradisi. Satu Profil Cerdas.", template: "%s · Birth Intelligence" },
  description: "Platform analisis kelahiran berbasis riset: perhitungan astrologi, metafisika Tionghoa, numerologi, weton Jawa dan kalender tradisional, lengkap dengan sumber dan kesimpulan karakter yang bisa dibagikan.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};
export const viewport: Viewport = { themeColor: "#07071a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
