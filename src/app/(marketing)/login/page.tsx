import type { Metadata } from "next";
import { LoginClient } from "./login-client";
import { publicConfig } from "@/config/public";
import { Notice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Masuk" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6">
      <div className="space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">Selamat datang</p>
        <h1 className="text-4xl font-semibold">Masuk untuk menyimpan profil dan membuat laporan</h1>
        <p className="text-muted">Gunakan akun Google atau tautan email sekali pakai. Data kelahiranmu privat dan dilindungi row-level security.</p>
      </div>
      <div className="glass rounded-3xl border p-6">
        {publicConfig.supabaseConfigured ? <LoginClient next={sp.next ?? "/dashboard"} error={sp.error} /> : (
          <Notice title="Autentikasi belum dikonfigurasi">Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY, lalu aktifkan provider Google di Supabase Auth. Sementara itu dashboard berjalan dalam mode demo.</Notice>
        )}
      </div>
    </main>
  );
}
