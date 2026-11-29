import { cn } from "@/lib/ui/cn";

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass rounded-3xl border", className)} {...p} />;
}
