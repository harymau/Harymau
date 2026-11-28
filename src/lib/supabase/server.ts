import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, features } from "@/config/env";

/** Request-scoped client that acts as the signed-in user (RLS enforced). */
export async function supabaseServer() {
  if (!features.supabase) return null;
  const store = await cookies();
  return createServerClient(env.supabaseUrl!, env.supabaseAnonKey!, {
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
  return createClient(env.supabaseUrl!, env.supabaseServiceRoleKey!, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function currentUser() {
  const sb = await supabaseServer();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}
