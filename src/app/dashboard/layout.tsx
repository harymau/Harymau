import { AppShell } from "@/components/layout/app-shell";
import { workspace } from "@/lib/data/workspace";
import { adminContext } from "@/lib/data/admin";
import { Notice } from "@/components/ui/misc";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ws = await workspace();
  const { t } = await getT();
  const isAdmin = ws.mode === "live" && (await adminContext()).mode === "admin";
  return (
    <AppShell userEmail={ws.mode === "live" ? ws.email : null} demo={ws.mode === "demo"} isAdmin={isAdmin}>
      {ws.mode === "demo" && (
        <Notice className="mb-6" title={t("Mode demo", "Demo mode")}>
          {t("Supabase belum dikonfigurasi, jadi dashboard ini menampilkan profil contoh fiktif yang dihitung langsung oleh mesin. Menyimpan data dan tafsiran AI membutuhkan variabel lingkungan di", "Supabase is not configured, so this dashboard shows fictional sample profiles calculated live by the engine. Saving data and AI interpretation need the environment variables in")} <code>docs/deployment.md</code>.
        </Notice>
      )}
      {children}
    </AppShell>
  );
}
