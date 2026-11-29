import { AppShell } from "@/components/layout/app-shell";
import { adminContext } from "@/lib/data/admin";
import { Notice, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await adminContext();
  const { t } = await getT();
  if (ctx.mode === "anonymous")
    return (
      <AppShell>
        <EmptyState icon={<ShieldAlert className="h-5 w-5" />} title={t("Masuk untuk membuka panel admin", "Log in to open the admin panel")} action={<ButtonLink href="/login?next=/admin">{t("Masuk", "Log in")}</ButtonLink>} />
      </AppShell>
    );
  if (ctx.mode === "forbidden" || ctx.mode === "no_service_role")
    return (
      <AppShell userEmail={ctx.email}>
        <EmptyState icon={<ShieldAlert className="h-5 w-5" />} title={ctx.mode === "forbidden" ? t("Akses admin ditolak", "Admin access denied") : t("Kunci service role belum diatur", "Service role key is not set")}>
          {ctx.mode === "forbidden"
            ? <>{t("Akun", "Account")} <b>{ctx.email}</b> {t("belum ber-role admin. Tambahkan email ini ke variabel", "is not an admin yet. Add this email to the")} <code>ADMIN_EMAILS</code> {t("lalu masuk ulang, atau minta admin lain mengubah peranmu.", "variable and log in again, or ask another admin to change your role.")}</>
            : <>{t("Panel admin membutuhkan", "The admin panel requires")} <code>SUPABASE_SERVICE_ROLE_KEY</code> {t("di server.", "on the server.")}</>}
        </EmptyState>
      </AppShell>
    );
  return (
    <AppShell isAdmin userEmail={ctx.mode === "admin" ? ctx.email : null} demo={ctx.mode === "demo"}>
      {ctx.mode === "demo" && (
        <Notice className="mb-6" title={t("Panel admin — mode demo", "Admin panel — demo mode")}>
          {t("Supabase belum dikonfigurasi, jadi panel ini hanya menampilkan konfigurasi sistem tanpa data pengguna. Setelah Supabase terhubung, hanya akun ber-role admin yang bisa membuka halaman ini.", "Supabase is not configured, so this panel only shows system configuration without user data. Once Supabase is connected, only admin accounts can open this page.")}
        </Notice>
      )}
      {children}
    </AppShell>
  );
}
