"use client";
import { createBrowserClient } from "@supabase/ssr";
import { AUTH_COOKIE_NAME, DB_SCHEMA } from "@/config/supabase-shared";

export function supabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createBrowserClient(url, key, { db: { schema: DB_SCHEMA }, cookieOptions: { name: AUTH_COOKIE_NAME } });
}
