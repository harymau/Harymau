import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { requireAdmin, setSourceStatus } from "@/lib/data/admin";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const ctx = await requireAdmin();
  const { status } = z.object({ status: z.enum(["verified", "unverified", "rejected"]) }).parse(await req.json());
  await setSourceStatus(ctx.admin, ctx.userId, (await params).id, status);
  return ok({ updated: true });
});
