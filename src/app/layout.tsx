import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLang } from "@/i18n/server";
import { LangProvider } from "@/i18n/client";

export const metadata: Metadata = {
  title: { default: "Birth Intelligence — Data Kelahiranmu. Banyak Tradisi. Satu Profil Cerdas.", template: "%s · Birth Intelligence" },
  description: "Platform analisis kelahiran berbasis riset: perhitungan astrologi, metafisika Tionghoa, numerologi, weton Jawa dan kalender tradisional, lengkap dengan sumber dan kesimpulan karakter yang bisa dibagikan.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};
export const viewport: Viewport = { themeColor: "#07071a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-screen"><LangProvider lang={lang}>{children}</LangProvider></body>
    </html>
  );
}
