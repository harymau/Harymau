"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Command, LogOut, Menu, Search, X } from "lucide-react";
import { APP_NAV } from "@/config/navigation";
import { NavIcon } from "./icon";
import { Logo } from "./logo";
import { cn } from "@/lib/ui/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5">
      <div className="px-2"><Logo light /></div>
      {APP_NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8c96ab]">{g.group}</p>
          <ul className="space-y-0.5">
            {g.items.map((i) => {
              const active = i.href === "/dashboard" ? path === i.href : path.startsWith(i.href);
              return (
                <li key={i.href}>
                  <Link href={i.href} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-white/10 text-white" : "text-[#c3cad8] hover:bg-white/5 hover:text-white")}>
                    <NavIcon name={i.icon} className={cn("h-4 w-4", active ? "text-gold" : "")} />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-[#c3cad8]">
        <p className="font-medium text-white">Research-grade, not fortune-telling</p>
        <p className="mt-1 leading-relaxed">Every statement is labelled CALCULATED, TRADITIONAL, SYNTHESIS, SPECULATIVE or UNVERIFIED.</p>
      </div>
    </nav>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const items = useMemo(() => APP_NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group }))).concat([
    { href: "/calculator", label: "Free calculator", icon: "Layers", desc: "Instant calculation without saving", group: "Public" },
    { href: "/systems", label: "Systems catalogue", icon: "Layers", desc: "All supported traditions", group: "Public" },
    { href: "/methodology", label: "Methodology", icon: "Library", desc: "Labels, research integrity", group: "Public" },
  ]), []);
  const filtered = items.filter((i) => (i.label + i.desc + i.group).toLowerCase().includes(q.toLowerCase()));
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [q]);
  if (!open) return null;
  const go = (href: string) => { onClose(); setQ(""); router.push(href); };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/40 px-4 pt-[12vh] backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to…" className="h-12 flex-1 bg-transparent text-sm outline-none"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(filtered.length - 1, i + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === "Enter" && filtered[idx]) go(filtered[idx].href);
              if (e.key === "Escape") onClose();
            }} />
          <kbd className="rounded border border-line px-1.5 text-[10px] text-muted">ESC</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {filtered.map((i, k) => (
            <li key={i.href}>
              <button onClick={() => go(i.href)} onMouseEnter={() => setIdx(k)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left", k === idx && "bg-paper")}>
                <NavIcon name={i.icon} className="h-4 w-4 text-gold" />
                <span className="flex-1"><span className="block text-sm text-ink">{i.label}</span><span className="block text-xs text-muted">{i.desc}</span></span>
                <span className="text-[10px] uppercase text-muted">{i.group}</span>
              </button>
            </li>
          ))}
          {!filtered.length && <li className="px-3 py-6 text-center text-sm text-muted">No matches</li>}
        </ul>
      </div>
    </div>
  );
}

export function AppShell({ children, userEmail, demo }: { children: React.ReactNode; userEmail?: string | null; demo?: boolean }) {
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const crumbs = path.split("/").filter(Boolean);
  async function signOut() {
    await supabaseBrowser()?.auth.signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen bg-navy md:block"><Sidebar /></aside>
      {mobile && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy"><Sidebar onNavigate={() => setMobile(false)} /></aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur md:px-8">
          <button className="cursor-pointer md:hidden" onClick={() => setMobile(true)} aria-label="Open navigation">{mobile ? <X /> : <Menu className="h-5 w-5" />}</button>
          <nav className="hidden min-w-0 items-center gap-1 text-sm text-muted sm:flex" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
                <Link href={"/" + crumbs.slice(0, i + 1).join("/")} className={cn("truncate capitalize hover:text-ink", i === crumbs.length - 1 && "text-ink")}>{c.length > 20 ? c.slice(0, 8) + "…" : c.replace("-", " ")}</Link>
              </span>
            ))}
          </nav>
          <button onClick={() => setPalette(true)} className="ml-auto flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 text-xs text-muted hover:text-ink">
            <Search className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Search & navigate</span>
            <kbd className="flex items-center gap-0.5 rounded border border-line px-1 text-[10px]"><Command className="h-2.5 w-2.5" />K</kbd>
          </button>
          {userEmail ? (
            <button onClick={signOut} title={`Sign out ${userEmail}`} className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-xs text-muted hover:text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[11px] font-semibold uppercase text-white">{userEmail[0]}</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : demo ? (
            <span className="rounded-full border border-gold/50 bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-trad">Demo mode</span>
          ) : null}
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
