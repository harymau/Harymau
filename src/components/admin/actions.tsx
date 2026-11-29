"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/ui/cn";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async (url: string, body: unknown) => {
    setBusy(true);
    setErr(null);
    const r = await fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    setBusy(false);
    if (!j?.ok) setErr(j?.error?.message ?? "Gagal");
    else router.refresh();
  };
  return { busy, err, run };
}

import { useT } from "@/i18n/client";

const pill = "cursor-pointer rounded-full border px-3 py-1 text-xs transition disabled:opacity-50";

export function DemoGuard({ demo, children }: { demo: boolean; children: React.ReactNode }) {
  const t = useT();
  return demo ? <span className="text-xs text-muted">{t("nonaktif (demo)", "disabled (demo)")}</span> : <>{children}</>;
}

export function RoleToggle({ id, role }: { id: string; role: string }) {
  const { busy, err, run } = useAction();
  const next = role === "admin" ? "user" : "admin";
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2">
      <button disabled={busy} onClick={() => run(`/api/admin/users/${id}`, { role: next })} className={cn(pill, next === "admin" ? "border-violet-400/40 text-violet-200 hover:bg-violet-500/20" : "border-white/15 text-ink-2 hover:bg-white/10")}>
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : next === "admin" ? t("Jadikan admin", "Make admin") : t("Jadikan user", "Make user")}
      </button>
      {err && <span className="text-xs text-rose-300">{err}</span>}
    </span>
  );
}

export function SourceActions({ id, status }: { id: string; status: string }) {
  const { busy, err, run } = useAction();
  const t = useT();
  const opts: [string, string, string][] = [
    ["verified", t("Verifikasi", "Verify"), "border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/15"],
    ["unverified", t("Belum", "Unverify"), "border-white/15 text-ink-2 hover:bg-white/10"],
    ["rejected", t("Tolak", "Reject"), "border-rose-400/40 text-rose-200 hover:bg-rose-500/15"],
  ];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {opts.filter(([k]) => k !== status).map(([k, l, c]) => (
        <button key={k} disabled={busy} onClick={() => run(`/api/admin/sources/${id}`, { status: k })} className={cn(pill, c)}>{l}</button>
      ))}
      {err && <span className="text-xs text-rose-300">{err}</span>}
    </span>
  );
}

export function JobActions({ id, status }: { id: string; status: string }) {
  const { busy, err, run } = useAction();
  const t = useT();
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {(status === "failed" || status === "cancelled") && <button disabled={busy} onClick={() => run(`/api/admin/jobs/${id}`, { action: "retry" })} className={cn(pill, "border-violet-400/40 text-violet-200 hover:bg-violet-500/20")}>{t("Ulangi", "Retry")}</button>}
      {(status === "running" || status === "queued") && <button disabled={busy} onClick={() => run(`/api/admin/jobs/${id}`, { action: "cancel" })} className={cn(pill, "border-rose-400/40 text-rose-200 hover:bg-rose-500/15")}>{t("Batalkan", "Cancel")}</button>}
      {err && <span className="text-xs text-rose-300">{err}</span>}
    </span>
  );
}

export function SystemToggle({ id, enabled }: { id: string; enabled: boolean }) {
  const { busy, err, run } = useAction();
  return (
    <span className="inline-flex items-center gap-2">
      <button disabled={busy} onClick={() => run(`/api/admin/systems/${id}`, { enabled: !enabled })} aria-pressed={enabled} className={cn("relative h-6 w-11 cursor-pointer rounded-full border transition", enabled ? "border-violet-300/50 bg-gradient-to-r from-violet-500 to-sky-500" : "border-white/15 bg-white/10")}>
        <span className={cn("absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all", enabled ? "left-[22px]" : "left-0.5")} />
      </button>
      {err && <span className="text-xs text-rose-300">{err}</span>}
    </span>
  );
}
