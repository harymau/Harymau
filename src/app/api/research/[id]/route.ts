import { handler, ok, ApiError } from "@/lib/security/http";
import { supabaseServer } from "@/lib/supabase/server";

export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { data } = await sb.from("research_jobs").select("*").eq("id", (await params).id).maybeSingle();
  if (!data) throw new ApiError(404, "not_found", "Riset tidak ditemukan");
  return ok(data);
});
