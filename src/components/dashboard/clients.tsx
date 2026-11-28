"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BirthForm, type BirthFormValues } from "@/components/forms/birth-form";
import { Button } from "@/components/ui/button";
import { Field, Select, Input } from "@/components/ui/form";
import { CheckCircle2, CircleDashed, Download, FileLock2, Loader2, MinusCircle, XCircle } from "lucide-react";

async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const j = await r.json().catch(() => ({ ok: false, error: { message: `HTTP ${r.status}` } }));
  if (!j.ok) throw new Error(j.error?.message ?? "Request failed");
  return j.data as T;
}

export function NewProfileClient({ demo }: { demo: boolean }) {
  const router = useRouter();
  return (
    <BirthForm
      submitLabel={demo ? "Save (requires Supabase)" : "Save profile & calculate"}
      onSubmit={async (payload) => {
        if (demo) return "Demo mode: saving is disabled until Supabase is configured. Use the free calculator meanwhile.";
        const p = await api<{ id: string }>("/api/birth-profiles", { method: "POST", body: JSON.stringify(payload) });
        router.push(`/dashboard/profiles/${p.id}`);
        router.refresh();
      }}
    />
  );
}

export function EditProfileClient({ id, initial, demo }: { id: string; initial: Partial<BirthFormValues>; demo: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="space-y-10">
      <BirthForm
        initial={initial}
        submitLabel="Save changes & recalculate"
        onSubmit={async (payload) => {
          if (demo) return "Demo mode: editing is disabled.";
          await api(`/api/birth-profiles/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
          router.push(`/dashboard/profiles/${id}`);
          router.refresh();
        }}
      />
      <div className="rounded-xl border border-[#e8c9c9] bg-[#fbf3f3] p-5">
        <p className="font-medium text-[#8a2f2f]">Delete this profile</p>
        <p className="mt-1 text-sm text-ink-2">The profile is hidden immediately; stored calculations and reports remain linked until account deletion.</p>
        {!confirm ? (
          <Button variant="outline" className="mt-3" onClick={() => setConfirm(true)} disabled={demo}>Delete profile…</Button>
        ) : (
          <div className="mt-3 flex gap-2">
            <Button variant="danger" onClick={async () => { await api(`/api/birth-profiles/${id}`, { method: "DELETE" }); router.push("/dashboard/profiles"); router.refresh(); }}>Confirm delete</Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function GenerateReport({ profiles, demo, defaultProfile }: { profiles: { id: string; label: string }[]; demo: boolean; defaultProfile?: string }) {
  const router = useRouter();
  const [profileId, setProfileId] = useState(defaultProfile ?? profiles[0]?.id ?? "");
  const [kind, setKind] = useState<"natal" | "yearly">("natal");
  const [year, setYear] = useState(new Date().getFullYear());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="grid gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(null);
        if (demo) return router.push(`/dashboard/reports/${profileId}`);
        setBusy(true);
        try {
          const r = await api<{ reportId: string }>("/api/reports", { method: "POST", body: JSON.stringify({ profileId, kind, ...(kind === "yearly" ? { targetYear: year } : {}) }) });
          router.push(`/dashboard/reports/${r.reportId}`);
        } catch (e) {
          setErr((e as Error).message);
          setBusy(false);
        }
      }}
    >
      <Field label="Birth profile"><Select value={profileId} onChange={(e) => setProfileId(e.target.value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></Field>
      <Field label="Report type"><Select value={kind} onChange={(e) => setKind(e.target.value as "natal" | "yearly")}><option value="natal">Full birth profile</option><option value="yearly">Yearly cycles</option></Select></Field>
      <Field label="Year"><Input type="number" min={1800} max={2200} value={year} disabled={kind !== "yearly"} onChange={(e) => setYear(Number(e.target.value))} /></Field>
      <Button type="submit" disabled={busy || !profileId}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{demo ? "Open demo report" : "Generate report"}</Button>
      {err && <p className="text-sm text-[#8a2f2f] md:col-span-4">{err}</p>}
    </form>
  );
}

type Step = { key: string; label: string; status: string; note?: string };
const ICON: Record<string, React.ReactNode> = {
  done: <CheckCircle2 className="h-4 w-4 text-emerald-700" />,
  running: <Loader2 className="h-4 w-4 animate-spin text-gold" />,
  pending: <CircleDashed className="h-4 w-4 text-muted" />,
  skipped: <MinusCircle className="h-4 w-4 text-muted" />,
  failed: <XCircle className="h-4 w-4 text-[#8a2f2f]" />,
};

/** Drives the background job one real step at a time and shows the actual step log. */
export function ReportProgress({ reportId, initialSteps, status }: { reportId: string; initialSteps: Step[]; status: string }) {
  const router = useRouter();
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [state, setState] = useState(status);
  const running = useRef(false);
  useEffect(() => {
    if (state === "completed" || state === "failed" || running.current) return;
    running.current = true;
    let cancelled = false;
    (async () => {
      while (!cancelled) {
        try {
          const job = await api<{ steps: Step[]; status: string }>(`/api/reports/${reportId}/advance`, { method: "POST" });
          setSteps(job.steps);
          setState(job.status);
          if (job.status === "completed" || job.status === "failed") break;
        } catch {
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
      if (!cancelled) router.refresh();
    })();
    return () => { cancelled = true; running.current = false; };
  }, [reportId, state, router]);
  return (
    <ol className="space-y-2 rounded-xl border border-line bg-white p-5">
      {steps.map((s) => (
        <li key={s.key} className="flex items-start gap-3 text-sm">
          <span className="mt-0.5">{ICON[s.status] ?? ICON.pending}</span>
          <span className="flex-1"><span className={s.status === "pending" ? "text-muted" : "text-ink"}>{s.label}</span>{s.note && <span className="block text-xs text-muted">{s.note}</span>}</span>
        </li>
      ))}
      {state === "failed" && <li className="text-sm text-[#8a2f2f]">The job failed after 3 attempts. The error is shown above.</li>}
    </ol>
  );
}

export function UnlockButton({ reportId, demo, label = "Unlock full report" }: { reportId: string; demo?: boolean; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="gold" disabled={busy || demo} onClick={async () => {
        setBusy(true);
        setErr(null);
        try {
          const r = await api<{ redirectUrl: string }>("/api/checkout", { method: "POST", body: JSON.stringify({ reportId }) });
          window.location.href = r.redirectUrl;
        } catch (e) {
          setErr((e as Error).message);
          setBusy(false);
        }
      }}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileLock2 className="h-4 w-4" />} {demo ? "Purchases disabled in demo" : label}
      </Button>
      {err && <span className="max-w-xs text-right text-xs text-[#8a2f2f]">{err}</span>}
    </div>
  );
}

/** Confirms a payment when returning from checkout (mock in dev, or Midtrans status re-check). */
export function CheckoutReturn() {
  const sp = useSearchParams();
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const mock = sp.get("mock_paid");
    const midtrans = sp.get("order_id");
    if (!mock && !midtrans) {
      if (sp.get("checkout") === "success") setMsg("Payment received — confirmation can take a few seconds. Refresh if the report is still locked.");
      if (sp.get("checkout") === "cancelled") setMsg("Checkout was cancelled. You have not been charged.");
      return;
    }
    (async () => {
      try {
        await api("/api/checkout/mock-confirm", { method: "POST", body: JSON.stringify(mock ? { orderRef: mock, provider: "mock" } : { orderRef: midtrans, provider: "midtrans" }) });
        setMsg("Payment confirmed. Your full report and licensed PDF are unlocked.");
        router.replace(window.location.pathname);
        router.refresh();
      } catch (e) {
        setMsg((e as Error).message);
      }
    })();
  }, [sp, router]);
  return msg ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{msg}</p> : null;
}

export function PdfButtons({ reportId, paid, demoHref }: { reportId: string; paid: boolean; demoHref?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <a href={demoHref ?? `/api/reports/${reportId}/pdf?mode=preview`} className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-4 text-sm hover:bg-paper-2"><Download className="h-4 w-4" /> Preview PDF</a>
      {paid && <a href={`/api/reports/${reportId}/pdf?mode=licensed`} className="inline-flex h-10 items-center gap-2 rounded-md bg-navy px-4 text-sm text-white hover:bg-navy-2"><FileLock2 className="h-4 w-4" /> Download licensed PDF</a>}
    </div>
  );
}

export function SettingsForm({ initial, ai, demo }: { initial: Record<string, string>; ai: Record<string, boolean>; demo: boolean }) {
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const opt = (k: string, options: [string, string][], label: string, hint?: string) => (
    <Field label={label} hint={hint}><Select value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })}>{options.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</Select></Field>
  );
  return (
    <form className="space-y-6" onSubmit={async (e) => {
      e.preventDefault();
      if (demo) return setMsg("Demo mode: preferences are not saved.");
      try { await api("/api/settings", { method: "PATCH", body: JSON.stringify(v) }); setMsg("Saved. New calculations use these conventions."); } catch (er) { setMsg((er as Error).message); }
    }}>
      <div className="grid gap-4 md:grid-cols-2">
        {opt("language", [["en", "English"], ["id", "Bahasa Indonesia"]], "Interface & report language")}
        {opt("report_depth", [["summary", "Summary"], ["standard", "Standard"], ["deep", "Deep"]], "Default report depth")}
        {opt("ai_provider", [["anthropic", `Anthropic Claude${ai.anthropic ? "" : " (not configured)"}`], ["gemini", `Google Gemini${ai.gemini ? "" : " (not configured)"}`], ["openai", `OpenAI${ai.openai ? "" : " (not configured)"}`], ["none", "No AI — calculations only"]], "AI provider", "Used only for synthesis; never for calculations.")}
        {opt("house_system", [["placidus", "Placidus"], ["whole_sign", "Whole Sign"]], "Western house system")}
        {opt("bazi_day_boundary", [["midnight", "Midnight (late Zi uses next day's stem)"], ["zi23", "23:00 (new day at Zi hour)"]], "BaZi day rollover")}
        {opt("bazi_solar_time", [["clock", "Civil clock time"], ["true_solar", "True solar time"]], "BaZi time basis")}
        {opt("numerology_y", [["consonant", "Y is a consonant"], ["vowel", "Y is a vowel"]], "Numerology: treatment of Y")}
      </div>
      <Button type="submit">Save preferences</Button>
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </form>
  );
}

export function DeleteAccount({ demo }: { demo: boolean }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <Field label='Type "DELETE" to permanently delete your account and all data'><Input value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <Button variant="danger" disabled={demo || text !== "DELETE"} onClick={async () => {
        try { await api("/api/account", { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) }); window.location.href = "/"; } catch (e) { setMsg((e as Error).message); }
      }}>Delete account permanently</Button>
      {msg && <p className="text-sm text-[#8a2f2f]">{msg}</p>}
    </div>
  );
}
