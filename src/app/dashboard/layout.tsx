import { AppShell } from "@/components/layout/app-shell";
import { workspace } from "@/lib/data/workspace";
import { Notice } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ws = await workspace();
  return (
    <AppShell userEmail={ws.mode === "live" ? ws.email : null} demo={ws.mode === "demo"}>
      {ws.mode === "demo" && (
        <Notice className="mb-6" title="Demo workspace">
          Supabase is not configured, so this dashboard shows fictional sample profiles calculated live by the engine. Saving, AI interpretation and purchases need the environment variables described in <code>docs/deployment.md</code>.
        </Notice>
      )}
      {children}
    </AppShell>
  );
}
