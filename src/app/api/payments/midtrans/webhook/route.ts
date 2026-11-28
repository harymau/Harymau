import { NextResponse } from "next/server";
import { verifyMidtransSignature, midtransStatus } from "@/services/payments/providers";
import { markOrderPaid, markOrderStatus } from "@/lib/data/reports";

export const runtime = "nodejs";

/** Midtrans HTTP notification. Signature verified, then status re-checked server-to-server. */
export async function POST(req: Request) {
  const n = await req.json().catch(() => null);
  if (!n || !verifyMidtransSignature(n)) return NextResponse.json({ ok: false }, { status: 401 });
  const s = await midtransStatus(n.order_id);
  if (s.paid) await markOrderPaid("midtrans", n.transaction_id ?? `${n.order_id}:${n.transaction_status}`, n.order_id, n);
  else if (["deny", "cancel", "failure"].includes(s.status)) await markOrderStatus("midtrans", n.order_id, "failed");
  else if (s.status === "expire") await markOrderStatus("midtrans", n.order_id, "expired");
  else if (["refund", "partial_refund"].includes(s.status)) await markOrderStatus("midtrans", n.order_id, "refunded");
  return NextResponse.json({ ok: true });
}
