import { AppShell } from "@/components/layout/app-shell";
import { workspace } from "@/lib/data/workspace";
import { adminContext } from "@/lib/data/admin";
import { Notice } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ws = await workspace();
  const isAdmin = ws.mode === "live" && (await adminContext()).mode === "admin";
  return (
    <AppShell userEmail={ws.mode === "live" ? ws.email : null} demo={ws.mode === "demo"} isAdmin={isAdmin}>
      {ws.mode === "demo" && (
        <Notice className="mb-6" title="Mode demo">
          Supabase belum dikonfigurasi, jadi dashboard ini menampilkan profil contoh fiktif yang dihitung langsung oleh mesin. Menyimpan data dan tafsiran AI membutuhkan variabel lingkungan di <code>docs/deployment.md</code>.
        </Notice>
      )}
      {children}
    </AppShell>
  );
}
