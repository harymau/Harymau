import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <circle cx="16" cy="16" r="14.5" fill="none" stroke="#a88b4a" strokeWidth="1.2" />
        <circle cx="16" cy="16" r="9" fill="none" stroke={light ? "#efe5cc" : "#14213d"} strokeWidth="1.2" />
        <circle cx="16" cy="7" r="2" fill="#a88b4a" />
        <path d="M16 16 L23 12" stroke={light ? "#efe5cc" : "#14213d"} strokeWidth="1.2" />
      </svg>
      <span className={`font-serif text-lg tracking-tight ${light ? "text-white" : "text-ink"}`}>
        Birth <span className="text-gold">Intelligence</span>
      </span>
    </Link>
  );
}
