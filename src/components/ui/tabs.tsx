"use client";
import { useState } from "react";
import { cn } from "@/lib/ui/cn";

export function Tabs({ tabs, initial, className }: { tabs: { id: string; label: React.ReactNode; content: React.ReactNode }[]; initial?: string; className?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  return (
    <div className={className}>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line pb-px [scrollbar-width:none]">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn("relative shrink-0 cursor-pointer px-3.5 py-2.5 text-sm transition-colors", active === t.id ? "text-ink after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-gold" : "text-muted hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="pt-6">{tabs.map((t) => (t.id === active ? <div key={t.id} className="animate-in">{t.content}</div> : null))}</div>
    </div>
  );
}
