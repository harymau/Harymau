import { z } from "zod";
import { handler, ok, ApiError } from "@/lib/security/http";
import { ensureUserRows, supabaseServer } from "@/lib/supabase/server";

const prefs = z.object({
  language: z.enum(["en", "id"]),
  report_depth: z.enum(["summary", "standard", "deep"]),
  ai_provider: z.enum(["anthropic", "gemini", "openai", "none"]),
  house_system: z.enum(["placidus", "whole_sign"]),
  bazi_day_boundary: z.enum(["midnight", "zi23"]),
  bazi_solar_time: z.enum(["clock", "true_solar"]),
  numerology_y: z.enum(["consonant", "vowel"]),
}).partial();

async function ctx() {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  await ensureUserRows(sb, data.user);
  return { sb, user: data.user };
}

export const GET = handler(async () => {
  const { sb, user } = await ctx();
  const { data } = await sb.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle();
  return ok(data);
});
export const PATCH = handler(async (req: Request) => {
  const { sb, user } = await ctx();
  const p = prefs.parse(await req.json());
  const { data, error } = await sb.from("user_preferences").upsert({ user_id: user.id, ...p, updated_at: new Date().toISOString() }).select("*").single();
  if (error) throw new ApiError(500, "db_error", error.message);
  return ok(data);
});
