"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Loader2, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/ui/cn";

const FORMATS = [
  { id: "story", label: "Story", hint: "9:16 · Instagram/WhatsApp/TikTok", w: 9, h: 16 },
  { id: "portrait", label: "Post", hint: "4:5 · Instagram feed", w: 4, h: 5 },
  { id: "square", label: "Square", hint: "1:1 · any feed", w: 1, h: 1 },
  { id: "landscape", label: "Landscape", hint: "1.91:1 · X/Facebook/LinkedIn", w: 1.91, h: 1 },
] as const;
type Format = (typeof FORMATS)[number]["id"];

/** Source of the card: a saved/demo profile id, or raw form input from the free calculator. */
export type ShareSource = { profileId: string } | { input: unknown };

export function ShareCardButton({ source, className, label = "Share as image" }: { source: ShareSource; className?: string; label?: string }) {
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
  const [showBirth, setShowBirth] = useState(false);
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
        const r = await fetch("/api/share-card", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...JSON.parse(sourceKey), format, showBirthData: showBirth }) });
        if (!r.ok) {
          const j = await r.json().catch(() => null);
          throw new Error(j?.error?.message ?? `Image generation failed (${r.status})`);
        }
        const b = await r.blob();
        if (cancelled) return;
        if (last.current) URL.revokeObjectURL(last.current);
        const u = URL.createObjectURL(b);
        last.current = u;
        setBlob(b);
        setUrl(u);
        const file = new File([b], "birth-profile.png", { type: "image/png" });
        setCanShare(typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] }));
      } catch (e) {
        if (!cancelled) setErr((e as Error).message);
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [format, showBirth, sourceKey]);

  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);

  const fileName = `birth-intelligence-${format}.png`;
  async function share() {
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: "My birth profile", text: "My birth profile across multiple traditions — Birth Intelligence" });
    } catch {
      /* user cancelled */
    }
  }
  const f = FORMATS.find((x) => x.id === format)!;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-2xl md:flex-row" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-1 items-center justify-center bg-[#0f1626] p-5">
          <div className="relative flex w-full items-center justify-center" style={{ aspectRatio: `${f.w} / ${f.h}`, maxHeight: "70vh", maxWidth: f.w >= f.h ? "100%" : `calc(70vh * ${f.w / f.h})` }}>
            {url && <img src={url} alt="Share card preview" className={cn("h-full w-full rounded-lg object-contain transition-opacity", busy && "opacity-40")} />}
            {busy && <Loader2 className="absolute h-8 w-8 animate-spin text-gold" />}
            {!url && !busy && <ImageIcon className="h-8 w-8 text-muted" />}
          </div>
        </div>
        <div className="w-full space-y-5 p-5 md:w-72">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-serif text-xl">Share as image</p>
              <p className="text-xs text-muted">PNG sized for social media. Only calculated results are shown.</p>
            </div>
            <button onClick={onClose} className="cursor-pointer text-muted hover:text-ink" aria-label="Close"><X className="h-5 w-5" /></button>
          </div>
          <div className="space-y-2">
            {FORMATS.map((x) => (
              <button key={x.id} onClick={() => setFormat(x.id)} className={cn("flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-sm", format === x.id ? "border-gold bg-gold-soft/50" : "border-line bg-white hover:border-gold/50")}>
                <span className="font-medium">{x.label}</span>
                <span className="text-[11px] text-muted">{x.hint}</span>
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={showBirth} onChange={(e) => setShowBirth(e.target.checked)} />
            <span>Show birth date, time & city<span className="block text-xs text-muted">Off by default — birth data can be used to identify you.</span></span>
          </label>
          {err && <p className="text-sm text-[#8a2f2f]">{err}</p>}
          <div className="space-y-2">
            {canShare && <Button className="w-full" disabled={!blob || busy} onClick={share}><Share2 className="h-4 w-4" /> Share…</Button>}
            <a href={url ?? undefined} download={fileName} className={cn("inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-line bg-white text-sm font-medium hover:bg-paper-2", (!url || busy) && "pointer-events-none opacity-50")}>
              <Download className="h-4 w-4" /> Download PNG
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
