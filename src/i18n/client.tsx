"use client";
import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { DEFAULT_LANG, LANG_COOKIE, translator, type Lang } from "./core";
import { cn } from "@/lib/ui/cn";

const Ctx = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useT = () => translator(useContext(Ctx));

/** Compact ID / EN switch. Stores the choice in a cookie for a year and re-renders server components. */
export function LangSwitch({ className }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();
  const set = (l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    router.refresh();
  };
  return (
    <div className={cn("inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-white/5 p-0.5 text-[11px] font-semibold", className)} role="group" aria-label="Language / Bahasa">
      <Languages className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-muted" />
      {(["id", "en"] as Lang[]).map((l) => (
        <button key={l} onClick={() => set(l)} aria-pressed={lang === l} className={cn("cursor-pointer rounded-full px-2 py-1 uppercase transition", lang === l ? "bg-gradient-to-r from-violet-500 to-sky-500 text-white" : "text-muted hover:text-white")}>
          {l}
        </button>
      ))}
    </div>
  );
}
