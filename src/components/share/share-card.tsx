"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Loader2, Share2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/ui/cn";

const FORMATS = [
  { id: "story", label: "Story", hint: "9:16 · IG/WA/TikTok", w: 9, h: 16 },
  { id: "portrait", label: "Post", hint: "4:5 · feed Instagram", w: 4, h: 5 },
  { id: "square", label: "Persegi", hint: "1:1 · semua feed", w: 1, h: 1 },
] as const;
type Format = (typeof FORMATS)[number]["id"];

/** Source of the card: a saved/demo profile id, or raw form input from the free calculator. */
export type ShareSource = { profileId: string } | { input: unknown };

export function ShareCardButton({ source, className, label = "Bagikan ke Story" }: { source: ShareSource; className?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="gold" className={className} onClick={() => setOpen(true)}><Share2 className="h-4 w-4" /> {label}</Button>
      {open && <ShareDialog source={source} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareDialog({ source, onClose }: { source: ShareSource; onClose: () => void }) {
  const [format, setFormat] = useState<Format>("story");
  const [showNickname, setShowNickname] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const last = useRef<string | null>(null);
  const sourceKey = JSON.stringify(source);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBusy(true);
      setErr(null);
      try {
        const r = await fetch("/api/share-card", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...JSON.parse(sourceKey), format, showNickname }) });
        if (!r.ok) {
          const j = await r.json().catch(() => null);
          throw new Error(j?.error?.message ?? `Gagal membuat gambar (${r.status})`);
        }
        const b = await r.blob();
        if (cancelled) return;
        if (last.current) URL.revokeObjectURL(last.current);
        const u = URL.createObjectURL(b);
        last.current = u;
        setBlob(b);
        setUrl(u);
        const file = new File([b], "karakterku.png", { type: "image/png" });
        setCanShare(typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] }));
      } catch (e) {
        if (!cancelled) setErr((e as Error).message);
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [format, showNickname, sourceKey]);

  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);

  const fileName = `karakterku-${format}.png`;
  async function share() {
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: "Gambaran karakterku", text: "Ini gambaran karakterku dari berbagai tradisi kelahiran ✨" });
    } catch {
      /* dibatalkan */
    }
  }
  const f = FORMATS.find((x) => x.id === format)!;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="glass-strong flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border md:flex-row" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-1 items-center justify-center bg-black/30 p-5">
          <div className="relative flex w-full items-center justify-center" style={{ aspectRatio: `${f.w} / ${f.h}`, maxHeight: "68vh", maxWidth: `calc(68vh * ${f.w / f.h})` }}>
            {url && <img src={url} alt="Pratinjau kartu" className={cn("h-full w-full rounded-2xl object-contain shadow-2xl transition-opacity", busy && "opacity-40")} />}
            {busy && <Loader2 className="absolute h-8 w-8 animate-spin text-violet-300" />}
            {!url && !busy && <ImageIcon className="h-8 w-8 text-muted" />}
          </div>
        </div>
        <div className="w-full space-y-5 overflow-y-auto p-5 md:w-80">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xl font-semibold">Bagikan karaktermu</p>
              <p className="text-xs text-muted">Gambar PNG siap diunggah ke Story atau feed.</p>
            </div>
            <button onClick={onClose} className="cursor-pointer text-muted hover:text-white" aria-label="Tutup"><X className="h-5 w-5" /></button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FORMATS.map((x) => (
              <button key={x.id} onClick={() => setFormat(x.id)} className={cn("cursor-pointer rounded-2xl border px-2 py-2.5 text-center text-sm transition-all", format === x.id ? "border-violet-400/60 bg-violet-500/20 text-white" : "border-white/10 bg-white/5 text-ink-2 hover:bg-white/10")}>
                <span className="block font-medium">{x.label}</span>
                <span className="block text-[10px] text-muted">{x.hint}</span>
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm">
            <input type="checkbox" className="mt-1 accent-violet-400" checked={showNickname} onChange={(e) => setShowNickname(e.target.checked)} />
            <span>Tampilkan nama panggilan<span className="block text-xs text-muted">Hanya nama depan/panggilan. Bawaan: tidak ditampilkan.</span></span>
          </label>
          <div className="flex gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-3 text-xs text-emerald-100">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>Aman dibagikan: kartu tidak memuat tanggal, jam, tempat lahir, zodiak, shio, maupun weton — sehingga tanggal lahirmu tidak bisa ditebak.</span>
          </div>
          {err && <p className="text-sm text-rose-300">{err}</p>}
          <div className="space-y-2">
            {canShare && <Button className="w-full" disabled={!blob || busy} onClick={share}><Share2 className="h-4 w-4" /> Bagikan…</Button>}
            <a href={url ?? undefined} download={fileName} className={cn("glass inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border text-sm font-medium hover:bg-white/10", (!url || busy) && "pointer-events-none opacity-50")}>
              <Download className="h-4 w-4" /> Unduh PNG
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
