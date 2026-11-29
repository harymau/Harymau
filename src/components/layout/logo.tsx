import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-400 via-violet-500 to-sky-400 shadow-[0_0_20px_-4px_rgba(167,139,250,0.9)]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 text-white" aria-hidden>
          <path fill="currentColor" d="M12 2c.6 4.6 2.9 7.4 7.5 8-4.6.6-6.9 3.4-7.5 8-.6-4.6-2.9-7.4-7.5-8C9.1 9.4 11.4 6.6 12 2Z" />
        </svg>
      </span>
      <span className="text-[17px] font-semibold tracking-tight text-white">
        Birth<span className="text-iridescent">Intelligence</span>
      </span>
    </Link>
  );
}
