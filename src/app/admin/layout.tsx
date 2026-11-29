import { AppShell } from "@/components/layout/app-shell";
import { adminContext } from "@/lib/data/admin";
import { Notice, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await adminContext();
  if (ctx.mode === "anonymous")
    return (
      <AppShell>
        <EmptyState icon={<ShieldAlert className="h-5 w-5" />} title="Masuk untuk membuka panel admin" action={<ButtonLink href="/login?next=/admin">Masuk</ButtonLink>} />
      </AppShell>
    );
  if (ctx.mode === "forbidden" || ctx.mode === "no_service_role")
    return (
      <AppShell userEmail={ctx.email}>
        <EmptyState icon={<ShieldAlert className="h-5 w-5" />} title={ctx.mode === "forbidden" ? "Akses admin ditolak" : "Kunci service role belum diatur"}>
          {ctx.mode === "forbidden"
            ? <>Akun <b>{ctx.email}</b> belum ber-role admin. Tambahkan email ini ke variabel <code>ADMIN_EMAILS</code> lalu masuk ulang, atau minta admin lain mengubah peranmu.</>
            : <>Panel admin membutuhkan <code>SUPABASE_SERVICE_ROLE_KEY</code> di server.</>}
        </EmptyState>
      </AppShell>
    );
  return (
    <AppShell isAdmin userEmail={ctx.mode === "admin" ? ctx.email : null} demo={ctx.mode === "demo"}>
      {ctx.mode === "demo" && (
        <Notice className="mb-6" title="Panel admin — mode demo">
          Supabase belum dikonfigurasi, jadi panel ini hanya menampilkan konfigurasi sistem tanpa data pengguna. Setelah Supabase terhubung, hanya akun ber-role admin yang bisa membuka halaman ini.
        </Notice>
      )}
      {children}
    </AppShell>
  );
}
