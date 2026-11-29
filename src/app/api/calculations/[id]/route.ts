import { handler, ok, ApiError } from "@/lib/security/http";
import { supabaseServer } from "@/lib/supabase/server";

export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { id } = await params;
  const { data: run } = await sb.from("calculation_runs").select("*").eq("id", id).maybeSingle();
  if (!run) throw new ApiError(404, "not_found", "Perhitungan tidak ditemukan");
  const { data: results } = await sb.from("calculation_results").select("*").eq("run_id", id);
  return ok({ run, results });
});
