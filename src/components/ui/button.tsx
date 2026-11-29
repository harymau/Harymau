import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/ui/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500 text-white shadow-[0_8px_30px_-8px_rgba(139,92,246,0.7)] hover:brightness-110",
        gold: "bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-400 text-white shadow-[0_8px_30px_-8px_rgba(217,70,239,0.7)] hover:brightness-110",
        outline: "glass border text-ink hover:bg-white/10",
        ghost: "text-ink-2 hover:bg-white/10 hover:text-white",
        link: "text-calc underline-offset-4 hover:underline px-0",
        danger: "bg-rose-500/90 text-white hover:bg-rose-500",
      },
      size: { sm: "h-8 px-3.5 text-xs", md: "h-10 px-5", lg: "h-12 px-7 text-base", icon: "h-9 w-9" },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;
export function Button({ className, variant, size, ...p }: Props) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...p} />;
}
export function ButtonLink({ href, className, variant, size, children, ...p }: { href: string; children: React.ReactNode; className?: string } & VariantProps<typeof buttonVariants> & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...p}>
      {children}
    </Link>
  );
}
