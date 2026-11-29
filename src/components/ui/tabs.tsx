"use client";
import { useState } from "react";
import { cn } from "@/lib/ui/cn";

export function Tabs({ tabs, initial, className }: { tabs: { id: string; label: React.ReactNode; content: React.ReactNode }[]; initial?: string; className?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  return (
    <div className={className}>
      <div role="tablist" className="glass inline-flex max-w-full gap-1 overflow-x-auto rounded-full border p-1 [scrollbar-width:none]">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn("shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm transition-all", active === t.id ? "bg-gradient-to-r from-violet-500/80 to-sky-500/70 text-white shadow-[0_4px_20px_-6px_rgba(139,92,246,0.8)]" : "text-muted hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="pt-6">{tabs.map((t) => (t.id === active ? <div key={t.id} className="animate-in">{t.content}</div> : null))}</div>
    </div>
  );
}
