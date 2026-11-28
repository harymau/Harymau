import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import { checkLink } from "@/services/research";

export const maxDuration = 60;

/** Vercel Cron: broken-link detection + releasing stale job leases. Protected by CRON_SECRET. */
export async function GET(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "service role missing" }, { status: 503 });
  const { data: sources } = await admin.from("research_sources").select("id,url").order("last_checked_at", { ascending: true, nullsFirst: true }).limit(25);
  let broken = 0;
  for (const s of sources ?? []) {
    const r = await checkLink(s.url);
    if (r.broken) broken++;
    await admin.from("research_sources").update({ http_status: r.status, is_broken: r.broken, last_checked_at: new Date().toISOString() }).eq("id", s.id);
    await admin.from("research_snapshots").insert({ source_id: s.id, content_hash: "head-check", http_status: r.status });
  }
  await admin.from("processing_jobs").update({ locked_until: null }).lt("locked_until", new Date().toISOString()).eq("status", "running");
  await admin.from("scheduled_jobs").update({ last_run_at: new Date().toISOString(), last_status: "ok" }).eq("id", "link-check");
  return NextResponse.json({ ok: true, checked: sources?.length ?? 0, broken });
}
