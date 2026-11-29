"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Sparkles, X } from "lucide-react";
import { Logo } from "./logo";
import { L, MARKETING_NAV } from "@/config/navigation";
import { LangSwitch, useLang, useT } from "@/i18n/client";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/ui/cn";

export function MarketingNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const lang = useLang();
  const t = useT();
  return (
    <header className="sticky top-3 z-40 px-3">
      <div className="glass-strong mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-full border px-3 pl-5">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {MARKETING_NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cn("rounded-full px-4 py-1.5 text-sm transition-colors", path.startsWith(n.href) ? "bg-white/10 text-white" : "text-ink-2 hover:text-white")}>
              {L(n, lang)}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <LangSwitch />
          <ButtonLink href="/login" variant="ghost" size="sm">{t("Masuk", "Log in")}</ButtonLink>
          <ButtonLink href="/calculator" size="sm"><Sparkles className="h-3.5 w-3.5" /> {t("Mulai Gratis", "Start Free")}</ButtonLink>
        </div>
        <div className="flex items-center gap-1 md:hidden"><LangSwitch />
        <button className="cursor-pointer rounded-full p-2 text-white" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button></div>
      </div>
      {open && (
        <div className="glass-strong mx-auto mt-2 max-w-6xl rounded-3xl border p-3 md:hidden">
          {MARKETING_NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-sm text-ink-2 hover:bg-white/10">{L(n, lang)}</Link>
          ))}
          <div className="mt-2 flex gap-2">
            <ButtonLink href="/login" variant="outline" size="sm" className="flex-1">{t("Masuk", "Log in")}</ButtonLink>
            <ButtonLink href="/calculator" size="sm" className="flex-1">{t("Mulai Gratis", "Start Free")}</ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
