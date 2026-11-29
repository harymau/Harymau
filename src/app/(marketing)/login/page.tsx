import type { Metadata } from "next";
import { LoginClient } from "./login-client";
import { publicConfig } from "@/config/public";
import { Notice } from "@/components/ui/misc";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Masuk", "Log in") };
}

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const { t } = await getT();
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6">
      <div className="space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">{t("Selamat datang", "Welcome")}</p>
        <h1 className="text-4xl font-semibold">{t("Masuk untuk menyimpan profil dan membuat laporan", "Log in to save profiles and create reports")}</h1>
        <p className="text-muted">{t("Gunakan akun Google atau tautan email sekali pakai. Data kelahiranmu privat dan dilindungi row-level security.", "Use your Google account or a one-time email link. Your birth data is private and protected by row-level security.")}</p>
      </div>
      <div className="glass rounded-3xl border p-6">
        {publicConfig.supabaseConfigured ? <LoginClient next={sp.next ?? "/dashboard"} error={sp.error} /> : (
          <Notice title={t("Autentikasi belum dikonfigurasi", "Authentication is not configured yet")}>{t("Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY, lalu aktifkan provider Google di Supabase Auth. Sementara itu dashboard berjalan dalam mode demo.", "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable the Google provider in Supabase Auth. Meanwhile the dashboard runs in demo mode.")}</Notice>
        )}
      </div>
    </main>
  );
}
