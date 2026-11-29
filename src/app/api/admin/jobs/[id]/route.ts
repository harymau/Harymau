import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { jobAction, requireAdmin } from "@/lib/data/admin";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const ctx = await requireAdmin();
  const { action } = z.object({ action: z.enum(["retry", "cancel"]) }).parse(await req.json());
  await jobAction(ctx.admin, ctx.userId, (await params).id, action);
  return ok({ updated: true });
});
