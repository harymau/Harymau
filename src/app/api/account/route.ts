import { handler, ok, ApiError } from "@/lib/security/http";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Deletes ONLY this app's data for the signed-in user (schema birth_intel).
 * The shared Supabase auth user is kept, so other apps using the same
 * project keep working for this person.
 */
export const DELETE = handler(async (req: Request) => {
  const sb = await supabaseServer();
  if (!sb) throw new ApiError(503, "not_configured", "Supabase belum dikonfigurasi");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  const { confirm } = await req.json().catch(() => ({ confirm: null }));
  if (confirm !== "HAPUS") throw new ApiError(422, "confirmation_required", 'Kirim {"confirm":"HAPUS"} untuk menghapus data');
  const { error } = await sb.rpc("delete_my_data");
  if (error) throw new ApiError(500, "delete_failed", error.message);
  await sb.auth.signOut();
  return ok({ deleted: true });
});
