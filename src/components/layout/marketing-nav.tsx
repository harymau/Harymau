"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { MARKETING_NAV } from "@/config/navigation";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/ui/cn";

export function MarketingNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {MARKETING_NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cn("rounded-md px-3 py-2 text-sm transition-colors", path.startsWith(n.href) ? "text-ink" : "text-muted hover:text-ink")}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <ButtonLink href="/login" variant="ghost" size="sm">Sign in</ButtonLink>
          <ButtonLink href="/dashboard/profiles/new" size="sm">Get started</ButtonLink>
        </div>
        <button className="cursor-pointer md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="border-t border-line bg-paper px-4 pb-4 md:hidden">
          {MARKETING_NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-line/60 py-3 text-sm">{n.label}</Link>
          ))}
          <div className="mt-3 flex gap-2">
            <ButtonLink href="/login" variant="outline" size="sm" className="flex-1">Sign in</ButtonLink>
            <ButtonLink href="/dashboard/profiles/new" size="sm" className="flex-1">Get started</ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
