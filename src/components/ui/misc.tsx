import { cn } from "@/lib/ui/cn";
import { AlertTriangle, Info } from "lucide-react";

export function Notice({ tone = "info", title, children, className }: { tone?: "info" | "warn"; title?: string; children: React.ReactNode; className?: string }) {
  const Icon = tone === "warn" ? AlertTriangle : Info;
  return (
    <div className={cn("flex gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur", tone === "warn" ? "border-amber-400/30 bg-amber-500/10 text-amber-100" : "glass text-ink-2", className)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "warn" ? "text-amber-300" : "text-violet-300")} />
      <div className="space-y-1">
        {title && <p className="font-medium text-ink">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, className, action }: { eyebrow?: string; title: string; description?: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="space-y-2">
        {eyebrow && <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-violet-200"><span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_#a78bfa]" />{eyebrow}</p>}
        <h1 className="text-3xl font-semibold leading-tight text-ink md:text-4xl">{title}</h1>
        {description && <p className="max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function KeyValue({ items, className }: { items: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2", className)}>
      {items.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 border-b border-dashed border-white/10 py-1.5">
          <dt className="text-xs uppercase tracking-wide text-muted">{k}</dt>
          <dd className="text-right text-sm font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="glass flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed px-6 py-14 text-center">
      {icon && <div className="rounded-2xl bg-violet-500/15 p-3 text-violet-300 ring-1 ring-violet-400/30">{icon}</div>}
      <h3 className="text-xl font-semibold">{title}</h3>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="glass rounded-3xl border px-5 py-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}
