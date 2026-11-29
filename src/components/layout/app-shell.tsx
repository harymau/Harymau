"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Command, LogOut, Menu, Search, X } from "lucide-react";
import { ADMIN_NAV, APP_NAV } from "@/config/navigation";
import { NavIcon } from "./icon";
import { Logo } from "./logo";
import { cn } from "@/lib/ui/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { LangSwitch, useLang, useT } from "@/i18n/client";

const CRUMB_EN: Record<string, string> = { admin: "Admin", users: "Users", sources: "Sources", jobs: "Jobs", audit: "Audit", dashboard: "Dashboard", profiles: "Profiles", new: "New", edit: "Edit", reports: "Reports", yearly: "Yearly", compare: "Compare", research: "Research", systems: "Systems", settings: "Settings" };
const CRUMB: Record<string, string> = { admin: "Admin", users: "Pengguna", sources: "Sumber", jobs: "Proses", audit: "Audit", dashboard: "Dashboard", profiles: "Profil", new: "Baru", edit: "Ubah", reports: "Laporan", yearly: "Tahunan", compare: "Bandingkan", research: "Riset", systems: "Sistem", settings: "Pengaturan" };
const isActive = (path: string, href: string) => (href === "/dashboard" || href === "/admin" ? path === href : href === "/dashboard/profiles" ? path.startsWith(href) && !path.startsWith("/dashboard/profiles/new") : path.startsWith(href));

function Sidebar({ onNavigate, isAdmin }: { onNavigate?: () => void; isAdmin?: boolean }) {
  const path = usePathname();
  const groups = isAdmin ? [...APP_NAV, ADMIN_NAV] : APP_NAV;
  const en = useLang() === "en";
  const t = useT();
  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5">
      <div className="px-2"><Logo /></div>
      {groups.map((g) => (
        <div key={g.group}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">{en ? g.groupEn : g.group}</p>
          <ul className="space-y-0.5">
            {g.items.map((i) => {
              const active = isActive(path, i.href);
              return (
                <li key={i.href}>
                  <Link href={i.href} onClick={onNavigate} className={cn("group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-all", active ? "bg-gradient-to-r from-violet-500/25 to-sky-500/10 text-white ring-1 ring-violet-400/30" : "text-ink-2 hover:bg-white/5 hover:text-white")}>
                    <NavIcon name={i.icon} className={cn("h-4 w-4", active ? "text-violet-300" : "text-muted group-hover:text-ink-2")} />
                    {en ? i.en : i.label}
                    {active && <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_#c4b5fd]" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="glass mt-auto rounded-2xl border p-3 text-xs text-ink-2">
        <p className="font-medium text-white">{t("Riset, bukan ramalan", "Research, not fortune-telling")}</p>
        <p className="mt-1 leading-relaxed text-muted">{t("Setiap pernyataan diberi label: DIHITUNG, TRADISI, SINTESIS, SPEKULATIF, atau BELUM TERVERIFIKASI.", "Every statement is labelled: CALCULATED, TRADITIONAL, SYNTHESIS, SPECULATIVE or UNVERIFIED.")}</p>
      </div>
    </nav>
  );
}

function CommandPalette({ open, onClose, isAdmin }: { open: boolean; onClose: () => void; isAdmin?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const en = useLang() === "en";
  const t = useT();
  const items = useMemo(() => (isAdmin ? [...APP_NAV, ADMIN_NAV] : APP_NAV).flatMap((g) => g.items.map((i) => ({ href: i.href, icon: i.icon, label: en ? i.en : i.label, desc: en ? i.descEn : i.desc, group: en ? g.groupEn : g.group }))).concat([
    { href: "/calculator", label: en ? "Free calculator" : "Kalkulator gratis", icon: "Layers", desc: en ? "Instant calculation, nothing saved" : "Hitung instan tanpa menyimpan", group: en ? "Public" : "Publik" },
    { href: "/systems", label: en ? "System catalogue" : "Katalog sistem", icon: "Layers", desc: en ? "All supported traditions" : "Semua tradisi yang didukung", group: en ? "Public" : "Publik" },
    { href: "/methodology", label: en ? "Methodology" : "Metodologi", icon: "Library", desc: en ? "Labels & research integrity" : "Label & integritas riset", group: en ? "Public" : "Publik" },
  ]), [isAdmin, en]);
  const filtered = items.filter((i) => (i.label + i.desc + i.group).toLowerCase().includes(q.toLowerCase()));
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [q]);
  if (!open) return null;
  const go = (href: string) => { onClose(); setQ(""); router.push(href); };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-md" onClick={onClose}>
      <div className="glass-strong w-full max-w-lg overflow-hidden rounded-3xl border" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-white/10 px-4">
          <Search className="h-4 w-4 text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Cari halaman…", "Search pages…")} className="h-13 flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-muted"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(filtered.length - 1, i + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === "Enter" && filtered[idx]) go(filtered[idx].href);
              if (e.key === "Escape") onClose();
            }} />
          <kbd className="rounded-md border border-white/15 px-1.5 text-[10px] text-muted">ESC</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {filtered.map((i, k) => (
            <li key={i.href}>
              <button onClick={() => go(i.href)} onMouseEnter={() => setIdx(k)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left", k === idx && "bg-white/10")}>
                <span className="rounded-xl bg-violet-500/15 p-2 ring-1 ring-violet-400/20"><NavIcon name={i.icon} className="h-4 w-4 text-violet-300" /></span>
                <span className="flex-1"><span className="block text-sm text-white">{i.label}</span><span className="block text-xs text-muted">{i.desc}</span></span>
                <span className="text-[10px] uppercase text-muted">{i.group}</span>
              </button>
            </li>
          ))}
          {!filtered.length && <li className="px-3 py-6 text-center text-sm text-muted">{t("Tidak ditemukan", "Nothing found")}</li>}
        </ul>
      </div>
    </div>
  );
}

/** Floating glass tab bar for phones. */
function MobileTabBar() {
  const path = usePathname();
  const tabs = APP_NAV.flatMap((g) => g.items).filter((i) => i.mobile);
  const en = useLang() === "en";
  return (
    <nav className="fixed inset-x-3 bottom-3 z-40 md:hidden" aria-label={en ? "Main navigation" : "Navigasi utama"}>
      <ul className="glass-strong flex items-center justify-around rounded-full border px-2 py-1.5">
        {tabs.map((tb) => {
          const active = isActive(path, tb.href);
          return (
            <li key={tb.href}>
              <Link href={tb.href} className={cn("flex h-11 w-11 items-center justify-center rounded-full transition-all", active ? "bg-gradient-to-br from-violet-500 to-sky-500 text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.9)]" : "text-ink-2")} aria-label={en ? tb.en : tb.label}>
                <NavIcon name={tb.icon} className="h-5 w-5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children, userEmail, demo, isAdmin }: { children: React.ReactNode; userEmail?: string | null; demo?: boolean; isAdmin?: boolean }) {
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const lang = useLang();
  const t = useT();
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
    <div className="min-h-screen md:grid md:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-screen p-3 md:block"><div className="glass-strong h-full rounded-3xl border"><Sidebar isAdmin={isAdmin} /></div></aside>
      {mobile && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobile(false)} />
          <aside className="glass-strong absolute inset-y-3 left-3 w-72 rounded-3xl border"><Sidebar isAdmin={isAdmin} onNavigate={() => setMobile(false)} /></aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-3 z-30 mx-3 mt-3 flex h-14 items-center gap-3 rounded-full border px-4 glass-strong md:mx-6">
          <button className="cursor-pointer text-white md:hidden" onClick={() => setMobile(true)} aria-label={t("Buka navigasi", "Open navigation")}>{mobile ? <X /> : <Menu className="h-5 w-5" />}</button>
          <nav className="hidden min-w-0 items-center gap-1 text-sm text-muted sm:flex" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
                <Link href={"/" + crumbs.slice(0, i + 1).join("/")} className={cn("truncate hover:text-white", i === crumbs.length - 1 && "text-white")}>{(lang === "en" ? CRUMB_EN : CRUMB)[c] ?? (c.length > 14 ? c.slice(0, 8) + "…" : c)}</Link>
              </span>
            ))}
          </nav>
          <button onClick={() => setPalette(true)} className="ml-auto flex h-9 cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 text-xs text-muted hover:text-white">
            <Search className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t("Cari & navigasi", "Search & navigate")}</span>
            <kbd className="flex items-center gap-0.5 rounded border border-white/15 px-1 text-[10px]"><Command className="h-2.5 w-2.5" />K</kbd>
          </button>
          <LangSwitch />
          {userEmail ? (
            <button onClick={signOut} title={`${t("Keluar", "Sign out")} (${userEmail})`} className="flex h-9 cursor-pointer items-center gap-2 rounded-full px-1 text-xs text-muted hover:text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-sky-500 text-[11px] font-semibold uppercase text-white">{userEmail[0]}</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : demo ? (
            <span className="rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-[11px] font-medium text-violet-200">{t("Mode demo", "Demo mode")}</span>
          ) : null}
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8 md:px-8 md:pb-10">{children}</main>
      </div>
      <MobileTabBar />
      <CommandPalette open={palette} isAdmin={isAdmin} onClose={() => setPalette(false)} />
    </div>
  );
}
