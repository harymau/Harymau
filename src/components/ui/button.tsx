import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/lib/ui/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-navy text-white hover:bg-navy-2",
        gold: "bg-gold text-white hover:bg-[#957a3e]",
        outline: "border border-line bg-white/60 text-ink hover:bg-paper-2",
        ghost: "text-ink-2 hover:bg-paper-2",
        link: "text-calc underline-offset-4 hover:underline px-0",
        danger: "bg-[#8a2f2f] text-white hover:bg-[#742626]",
      },
      size: { sm: "h-8 px-3 text-xs", md: "h-10 px-4", lg: "h-12 px-6 text-base", icon: "h-9 w-9" },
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
