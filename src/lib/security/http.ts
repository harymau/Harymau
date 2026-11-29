import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = <T>(data: T, init?: number) => NextResponse.json({ ok: true, data }, { status: init ?? 200 });

export function fail(e: unknown) {
  if (e instanceof ApiError) return NextResponse.json({ ok: false, error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
  if (e instanceof ZodError) return NextResponse.json({ ok: false, error: { code: "validation_error", message: "Input tidak valid", details: e.issues } }, { status: 422 });
  console.error("[api] unhandled", e);
  return NextResponse.json({ ok: false, error: { code: "internal_error", message: "Terjadi kesalahan server" } }, { status: 500 });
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
