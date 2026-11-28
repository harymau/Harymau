import type { Metadata } from "next";
import { LoginClient } from "./login-client";
import { publicConfig } from "@/config/public";
import { Notice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6">
      <div className="space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Welcome</p>
        <h1 className="font-serif text-4xl">Sign in to save profiles and generate reports</h1>
        <p className="text-muted">Use Google or a one-time email link. Your birth data is private by default and protected by row-level security.</p>
      </div>
      <div className="rounded-2xl border border-line bg-white p-6">
        {publicConfig.supabaseConfigured ? <LoginClient next={sp.next ?? "/dashboard"} error={sp.error} /> : (
          <Notice title="Authentication not configured">Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, and enable the Google provider in Supabase Auth. Meanwhile the dashboard runs in demo mode.</Notice>
        )}
      </div>
    </main>
  );
}
