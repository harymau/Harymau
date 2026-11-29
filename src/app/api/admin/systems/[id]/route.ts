import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { requireAdmin, setSystemEnabled } from "@/lib/data/admin";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const ctx = await requireAdmin();
  const { enabled } = z.object({ enabled: z.boolean() }).parse(await req.json());
  await setSystemEnabled(ctx.admin, ctx.userId, (await params).id, enabled);
  return ok({ updated: true });
});
