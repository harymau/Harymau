import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { startCheckout } from "@/lib/data/reports";

export const POST = handler(async (req: Request) => {
  rateLimit(`checkout:${clientKey(req)}`, 5, 60_000);
  const { reportId, productId } = z.object({ reportId: z.string().uuid(), productId: z.string().default("full_report_pdf") }).parse(await req.json());
  return ok(await startCheckout(reportId, productId));
});
