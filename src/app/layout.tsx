import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Birth Intelligence — Your Birth Data. Multiple Traditions. One Intelligent Profile.", template: "%s · Birth Intelligence" },
  description: "A research-oriented personal birth analysis platform: deterministic calculations across astrology, Chinese metaphysics, numerology and traditional calendars, with traceable sources and clearly labelled interpretations.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};
export const viewport: Viewport = { themeColor: "#14213d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
