"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BirthForm, type BirthFormValues } from "@/components/forms/birth-form";
import { Button } from "@/components/ui/button";
import { Field, Select, Input } from "@/components/ui/form";
import { CheckCircle2, CircleDashed, Loader2, MinusCircle, XCircle } from "lucide-react";

async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const j = await r.json().catch(() => ({ ok: false, error: { message: `HTTP ${r.status}` } }));
  if (!j.ok) throw new Error(j.error?.message ?? "Permintaan gagal");
  return j.data as T;
}

export function NewProfileClient({ demo }: { demo: boolean }) {
  const router = useRouter();
  return (
    <BirthForm
      submitLabel={demo ? "Simpan (butuh Supabase)" : "Simpan profil & hitung"}
      onSubmit={async (payload) => {
        if (demo) return "Mode demo: penyimpanan nonaktif sampai Supabase dikonfigurasi. Sementara itu gunakan kalkulator gratis.";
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
        submitLabel="Simpan perubahan & hitung ulang"
        onSubmit={async (payload) => {
          if (demo) return "Mode demo: pengeditan nonaktif.";
          await api(`/api/birth-profiles/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
          router.push(`/dashboard/profiles/${id}`);
          router.refresh();
        }}
      />
      <div className="rounded-3xl border border-rose-400/30 bg-rose-500/10 p-5">
        <p className="font-medium text-rose-300">Hapus profil ini</p>
        <p className="mt-1 text-sm text-ink-2">Profil langsung disembunyikan; perhitungan dan laporan tersimpan tetap terhubung sampai data akun dihapus.</p>
        {!confirm ? (
          <Button variant="outline" className="mt-3" onClick={() => setConfirm(true)} disabled={demo}>Hapus profil…</Button>
        ) : (
          <div className="mt-3 flex gap-2">
            <Button variant="danger" onClick={async () => { await api(`/api/birth-profiles/${id}`, { method: "DELETE" }); router.push("/dashboard/profiles"); router.refresh(); }}>Ya, hapus</Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Batal</Button>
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
      className="glass grid gap-4 rounded-3xl border p-5 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end"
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
      <Field label="Profil kelahiran"><Select value={profileId} onChange={(e) => setProfileId(e.target.value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></Field>
      <Field label="Jenis laporan"><Select value={kind} onChange={(e) => setKind(e.target.value as "natal" | "yearly")}><option value="natal">Profil kelahiran lengkap</option><option value="yearly">Siklus tahunan</option></Select></Field>
      <Field label="Tahun"><Input type="number" min={1800} max={2200} value={year} disabled={kind !== "yearly"} onChange={(e) => setYear(Number(e.target.value))} /></Field>
      <Button type="submit" disabled={busy || !profileId}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{demo ? "Buka laporan demo" : "Buat laporan"}</Button>
      {err && <p className="text-sm text-rose-300 md:col-span-4">{err}</p>}
    </form>
  );
}

type Step = { key: string; label: string; status: string; note?: string };
const ICON: Record<string, React.ReactNode> = {
  done: <CheckCircle2 className="h-4 w-4 text-emerald-300" />,
  running: <Loader2 className="h-4 w-4 animate-spin text-violet-300" />,
  pending: <CircleDashed className="h-4 w-4 text-muted" />,
  skipped: <MinusCircle className="h-4 w-4 text-muted" />,
  failed: <XCircle className="h-4 w-4 text-rose-300" />,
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
    <ol className="glass space-y-2 rounded-3xl border p-5">
      {steps.map((s) => (
        <li key={s.key} className="flex items-start gap-3 text-sm">
          <span className="mt-0.5">{ICON[s.status] ?? ICON.pending}</span>
          <span className="flex-1"><span className={s.status === "pending" ? "text-muted" : "text-ink"}>{s.label}</span>{s.note && <span className="block text-xs text-muted">{s.note}</span>}</span>
        </li>
      ))}
      {state === "failed" && <li className="text-sm text-rose-300">Proses gagal setelah 3 kali percobaan. Galatnya tertera di atas.</li>}
    </ol>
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
      if (demo) return setMsg("Mode demo: preferensi tidak disimpan.");
      try { await api("/api/settings", { method: "PATCH", body: JSON.stringify(v) }); setMsg("Tersimpan. Perhitungan baru memakai konvensi ini."); } catch (er) { setMsg((er as Error).message); }
    }}>
      <div className="grid gap-4 md:grid-cols-2">
        {opt("language", [["en", "English"], ["id", "Bahasa Indonesia"]], "Bahasa laporan")}
        {opt("report_depth", [["summary", "Ringkas"], ["standard", "Standar"], ["deep", "Mendalam"]], "Kedalaman laporan bawaan")}
        {opt("ai_provider", [["anthropic", `Anthropic Claude${ai.anthropic ? "" : " (belum dikonfigurasi)"}`], ["gemini", `Google Gemini${ai.gemini ? "" : " (belum dikonfigurasi)"}`], ["openai", `OpenAI${ai.openai ? "" : " (belum dikonfigurasi)"}`], ["none", "Tanpa AI — perhitungan saja"]], "Penyedia AI", "Hanya untuk sintesis; tidak pernah untuk perhitungan.")}
        {opt("house_system", [["placidus", "Placidus"], ["whole_sign", "Whole Sign"]], "Sistem rumah astrologi Barat")}
        {opt("bazi_day_boundary", [["midnight", "Tengah malam (Zi akhir memakai batang hari berikutnya)"], ["zi23", "23.00 (hari baru di jam Zi)"]], "Pergantian hari BaZi")}
        {opt("bazi_solar_time", [["clock", "Jam sipil"], ["true_solar", "Waktu matahari sejati"]], "Dasar waktu BaZi")}
        {opt("numerology_y", [["consonant", "Y sebagai konsonan"], ["vowel", "Y sebagai vokal"]], "Numerologi: perlakuan huruf Y")}
      </div>
      <Button type="submit">Simpan preferensi</Button>
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </form>
  );
}

export function DeleteAccount({ demo }: { demo: boolean }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <Field label='Ketik "HAPUS" untuk menghapus semua data di aplikasi ini'><Input value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <Button variant="danger" disabled={demo || text !== "HAPUS"} onClick={async () => {
        try { await api("/api/account", { method: "DELETE", body: JSON.stringify({ confirm: "HAPUS" }) }); window.location.href = "/"; } catch (e) { setMsg((e as Error).message); }
      }}>Hapus data saya permanen</Button>
      {msg && <p className="text-sm text-rose-300">{msg}</p>}
    </div>
  );
}
