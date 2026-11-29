import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/i18n/core";

/** English versions of server messages; the Indonesian text is the key. */
const EN: Record<string, string> = {
  "Input tidak valid": "Invalid input",
  "Terjadi kesalahan server": "Internal server error",
  "Supabase belum dikonfigurasi": "Supabase is not configured",
  "Proses tidak ditemukan": "Job not found",
  "Profil kelahiran tidak ditemukan": "Birth profile not found",
  "Laporan tidak ditemukan": "Report not found",
  "Riset tidak ditemukan": "Research job not found",
  "Perhitungan tidak ditemukan": "Calculation not found",
  "Lokasi tidak ditemukan": "Location not found",
  "Nama lengkap wajib diisi": "Full name is required",
  "Tanggal tidak valid atau di luar rentang (1800–2100)": "Invalid date or outside the supported range (1800–2100)",
  "Zona waktu IANA tidak dikenal": "Unknown IANA time zone",
  "Isi jam lahir atau tandai sebagai tidak diketahui": "Enter the birth time or mark it as unknown",
  "Lintang dan bujur harus diisi bersamaan": "Latitude and longitude must be provided together",
  "Terlalu banyak permintaan. Coba lagi sebentar lagi.": "Too many requests. Please try again shortly.",
};
async function isEn() {
  try {
    return (await cookies()).get(LANG_COOKIE)?.value === "en";
  } catch {
    return false;
  }
}
export const localizeMessage = (m: string, en: boolean) => {
  if (!en) return m;
  const rl = /^Terlalu banyak permintaan\. Coba lagi dalam (\d+) detik\.$/.exec(m);
  return rl ? `Too many requests. Try again in ${rl[1]} seconds.` : EN[m] ?? m;
};

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = <T>(data: T, init?: number) => NextResponse.json({ ok: true, data }, { status: init ?? 200 });

export async function fail(e: unknown) {
  const en = await isEn();
  const L = (m: string) => localizeMessage(m, en);
  if (e instanceof ApiError) return NextResponse.json({ ok: false, error: { code: e.code, message: L(e.message), details: e.details } }, { status: e.status });
  if (e instanceof ZodError) {
    const issues = e.issues.map((i) => ({ ...i, message: L(i.message) }));
    return NextResponse.json({ ok: false, error: { code: "validation_error", message: `${L("Input tidak valid")}: ${issues.map((i) => i.message).join("; ")}`, details: issues } }, { status: 422 });
  }
  console.error("[api] unhandled", e);
  return NextResponse.json({ ok: false, error: { code: "internal_error", message: L("Terjadi kesalahan server") } }, { status: 500 });
}

/** Wraps a route handler with consistent errors + timing log. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    const t = Date.now();
    try {
      const res = await fn(...args);
      return res;
    } catch (e) {
      return fail(e);
    } finally {
      const req = args[0] as Request | undefined;
      if (req?.url) console.info(`[api] ${req.method} ${new URL(req.url).pathname} ${Date.now() - t}ms`);
    }
  };
}
