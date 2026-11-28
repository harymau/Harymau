import { cn } from "@/lib/ui/cn";

export function Label({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-sm font-medium text-ink-2", className)} {...p} />;
}
export function Input({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink placeholder:text-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20", className)} {...p} />;
}
export function Select({ className, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20", className)} {...p} />;
}
export function Hint({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-xs leading-relaxed text-muted", className)} {...p} />;
}
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode; htmlFor?: string }) {
  // Wrapping <label> associates the text with the control for screen readers and tests.
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink-2">{label}</span>
      {children}
      {error ? <span className="text-xs text-[#8a2f2f]">{error}</span> : hint ? <span className="text-xs leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}
