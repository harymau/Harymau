import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { confirmMockPayment, refreshMidtransOrder } from "@/lib/data/reports";

export const POST = handler(async (req: Request) => {
  const { orderRef, provider } = z.object({ orderRef: z.string().min(3), provider: z.enum(["mock", "midtrans"]).default("mock") }).parse(await req.json());
  return ok(provider === "mock" ? await confirmMockPayment(orderRef) : await refreshMidtransOrder(orderRef));
});
