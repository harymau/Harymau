import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, features } from "@/config/env";
import { AUTH_COOKIE_NAME, DB_SCHEMA } from "@/config/supabase-shared";

/** Request-scoped client that acts as the signed-in user (RLS enforced). */
export async function supabaseServer() {
  if (!features.supabase) return null;
  const store = await cookies();
  return createServerClient(env.supabaseUrl!, env.supabaseAnonKey!, {
    db: { schema: DB_SCHEMA },
    cookieOptions: { name: AUTH_COOKIE_NAME },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are refreshed by the proxy instead.
        }
      },
    },
  });
}

/** Service-role client. Server-only; bypasses RLS — use only after explicit ownership checks. */
export function supabaseAdmin() {
  if (!features.serviceRole) return null;
  return createClient(env.supabaseUrl!, env.supabaseServiceRoleKey!, { db: { schema: DB_SCHEMA }, auth: { persistSession: false, autoRefreshToken: false } });
}

const ensured = new Set<string>();

/**
 * Creates this app's profile + preferences rows on first use. Replaces an
 * auth.users trigger, so other apps sharing the Supabase project are untouched.
 */
export async function ensureUserRows(sb: NonNullable<Awaited<ReturnType<typeof supabaseServer>>>, user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }) {
  if (ensured.has(user.id)) return;
  await sb.from("profiles").upsert({ id: user.id, display_name: (user.user_metadata?.full_name as string) ?? user.email ?? null, avatar_url: (user.user_metadata?.avatar_url as string) ?? null }, { onConflict: "id", ignoreDuplicates: true });
  await sb.from("user_preferences").upsert({ user_id: user.id, language: "id" }, { onConflict: "user_id", ignoreDuplicates: true });
  // Bootstrap admins from ADMIN_EMAILS (service role bypasses the role guard trigger).
  if (user.email && env.adminEmails.includes(user.email.toLowerCase())) {
    const admin = supabaseAdmin();
    await admin?.from("profiles").update({ role: "admin" }).eq("id", user.id).neq("role", "admin");
  }
  ensured.add(user.id);
}

export async function currentUser() {
  const sb = await supabaseServer();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}
