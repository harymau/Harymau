import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env, features } from "@/config/env";

export interface CheckoutRequest {
  orderRef: string;
  amount: number; // IDR (zero-decimal)
  currency: string;
  productName: string;
  customer: { name: string; email: string };
  successUrl: string;
  cancelUrl: string;
}
export interface CheckoutSession {
  redirectUrl: string;
  sessionId: string;
}
export interface PaymentProvider {
  id: "midtrans" | "stripe" | "mock";
  configured: boolean;
  createCheckout(req: CheckoutRequest): Promise<CheckoutSession>;
}

// ---------------------------------------------------------------- Midtrans (Snap)
const midtransBase = () => (env.midtransProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com");
const midtransApi = () => (env.midtransProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com");
const midtransAuth = () => "Basic " + Buffer.from(`${env.midtransServerKey}:`).toString("base64");

export const midtrans: PaymentProvider = {
  id: "midtrans",
  configured: features.payments.midtrans,
  async createCheckout(req) {
    const res = await fetch(`${midtransBase()}/snap/v1/transactions`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", authorization: midtransAuth() },
      body: JSON.stringify({
        transaction_details: { order_id: req.orderRef, gross_amount: req.amount },
        item_details: [{ id: "report", price: req.amount, quantity: 1, name: req.productName.slice(0, 50) }],
        customer_details: { first_name: req.customer.name.slice(0, 50), email: req.customer.email },
        callbacks: { finish: req.successUrl },
      }),
    });
    if (!res.ok) throw new Error(`Midtrans ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const d = await res.json();
    return { redirectUrl: d.redirect_url, sessionId: d.token };
  },
};

/** signature_key = SHA512(order_id + status_code + gross_amount + ServerKey) */
export function verifyMidtransSignature(n: { order_id: string; status_code: string; gross_amount: string; signature_key: string }, serverKey = env.midtransServerKey ?? ""): boolean {
  const expected = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + serverKey).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(n.signature_key ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Server-to-server status check (defence in depth against forged notifications). */
export async function midtransStatus(orderRef: string): Promise<{ paid: boolean; status: string }> {
  const res = await fetch(`${midtransApi()}/v2/${encodeURIComponent(orderRef)}/status`, { headers: { accept: "application/json", authorization: midtransAuth() } });
  const d = await res.json();
  const paid = d.transaction_status === "settlement" || (d.transaction_status === "capture" && d.fraud_status === "accept");
  return { paid, status: d.transaction_status ?? "unknown" };
}

// ---------------------------------------------------------------- Stripe Checkout
export const stripe: PaymentProvider = {
  id: "stripe",
  configured: features.payments.stripe,
  async createCheckout(req) {
    const form = new URLSearchParams({
      mode: "payment",
      success_url: req.successUrl,
      cancel_url: req.cancelUrl,
      client_reference_id: req.orderRef,
      customer_email: req.customer.email,
      "metadata[order_ref]": req.orderRef,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": req.currency.toLowerCase(),
      // Stripe expresses IDR in minor units (×100)
      "line_items[0][price_data][unit_amount]": String(req.currency === "IDR" ? req.amount * 100 : req.amount),
      "line_items[0][price_data][product_data][name]": req.productName,
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { authorization: `Bearer ${env.stripeSecretKey}`, "content-type": "application/x-www-form-urlencoded" },
      body: form,
    });
    if (!res.ok) throw new Error(`Stripe ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const d = await res.json();
    return { redirectUrl: d.url, sessionId: d.id };
  },
};

/** Verifies the Stripe-Signature header (t=…,v1=…) with a 5-minute tolerance. */
export function verifyStripeSignature(raw: string, header: string | null, secret = env.stripeWebhookSecret ?? "", now = Date.now()): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  return header.split(",").filter((p) => p.startsWith("v1=")).some((p) => {
    const sig = Buffer.from(p.slice(3));
    const exp = Buffer.from(expected);
    return sig.length === exp.length && timingSafeEqual(sig, exp);
  });
}

// ---------------------------------------------------------------- Mock (development only)
export const mock: PaymentProvider = {
  id: "mock",
  configured: features.payments.mock,
  async createCheckout(req) {
    if (!features.payments.mock) throw new Error("Mock payments are disabled in production.");
    return { redirectUrl: `${req.successUrl}${req.successUrl.includes("?") ? "&" : "?"}mock_paid=${encodeURIComponent(req.orderRef)}`, sessionId: `mock_${req.orderRef}` };
  },
};

export function activePaymentProvider(): PaymentProvider | null {
  const p = { midtrans, stripe, mock }[env.paymentProvider];
  return p?.configured ? p : null;
}
