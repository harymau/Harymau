import Link from "next/link";
import { workspace } from "@/lib/data/workspace";
import { listOrders } from "@/lib/data/reports";
import { SectionHeading, EmptyState, Notice } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { CreditCard, FileLock2 } from "lucide-react";
import { features, env } from "@/config/env";

export default async function BillingPage() {
  const ws = await workspace();
  const orders = ws.mode === "live" ? await listOrders() : [];
  const fmt = (a: number, c: string) => new Intl.NumberFormat(c === "IDR" ? "id-ID" : "en-US", { style: "currency", currency: c, maximumFractionDigits: c === "IDR" ? 0 : 2 }).format(a);
  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Account" title="Purchases & licensed PDFs" description="Each unlocked report has its own PDF password. Licensed PDFs are AES-256 encrypted, watermarked with your name and order number, and allow printing but not copying or editing." />
      <Notice title="Payment provider">
        Active: <b>{env.paymentProvider}</b> — {features.payments[env.paymentProvider] ? "configured" : "not configured"}.{env.paymentProvider === "mock" && " Mock payments unlock instantly and are refused in production."}
      </Notice>
      {orders.length === 0 ? (
        <EmptyState icon={<CreditCard className="h-5 w-5" />} title="No purchases yet">Open a completed report and choose “Unlock full report”.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-paper text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">PDF password</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-line/70">
                  <td className="px-4 py-3"><span className="font-mono text-xs">{o.order_ref}</span><span className="block text-xs text-muted">{o.provider} · {new Date(o.created_at).toLocaleDateString()}</span></td>
                  <td className="px-4 py-3">{fmt(o.amount, o.currency)}</td>
                  <td className="px-4 py-3"><Badge className={o.status === "paid" ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800"}>{o.status}</Badge></td>
                  <td className="px-4 py-3 font-mono">{o.status === "paid" ? o.pdf_password : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    {o.status === "paid" ? <a className="inline-flex items-center gap-1 text-calc hover:underline" href={`/api/reports/${o.report_id}/pdf?mode=licensed`}><FileLock2 className="h-4 w-4" /> Download</a> : <Link className="text-calc hover:underline" href={`/dashboard/reports/${o.report_id}`}>Open report</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
