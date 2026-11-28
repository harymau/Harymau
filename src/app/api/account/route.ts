import { handler, ok, ApiError } from "@/lib/security/http";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";

/** Permanently deletes the account; cascades remove profiles, runs, reports and orders. */
export const DELETE = handler(async (req: Request) => {
  const sb = await supabaseServer();
  const admin = supabaseAdmin();
  if (!sb || !admin) throw new ApiError(503, "not_configured", "Supabase is not configured");
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Sign in required");
  const { confirm } = await req.json().catch(() => ({ confirm: null }));
  if (confirm !== "DELETE") throw new ApiError(422, "confirmation_required", 'Send {"confirm":"DELETE"} to delete your account');
  await admin.from("audit_logs").insert({ user_id: null, action: "account.delete", meta: { deleted_user: data.user.id } });
  const { error } = await admin.auth.admin.deleteUser(data.user.id);
  if (error) throw new ApiError(500, "delete_failed", error.message);
  await sb.auth.signOut();
  return ok({ deleted: true });
});
