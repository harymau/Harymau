import { NextResponse } from "next/server";
import { verifyStripeSignature } from "@/services/payments/providers";
import { markOrderPaid, markOrderStatus } from "@/lib/data/reports";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature"))) return NextResponse.json({ ok: false }, { status: 400 });
  const event = JSON.parse(raw);
  const session = event.data?.object ?? {};
  const orderRef = session.client_reference_id ?? session.metadata?.order_ref;
  if (orderRef) {
    if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && session.payment_status === "paid") await markOrderPaid("stripe", event.id, orderRef, { id: event.id, type: event.type });
    if (event.type === "checkout.session.expired") await markOrderStatus("stripe", orderRef, "expired");
    if (event.type === "checkout.session.async_payment_failed") await markOrderStatus("stripe", orderRef, "failed");
  }
  return NextResponse.json({ received: true });
}
