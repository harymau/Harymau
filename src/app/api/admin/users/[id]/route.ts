import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { requireAdmin, setUserRole } from "@/lib/data/admin";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const ctx = await requireAdmin();
  const { role } = z.object({ role: z.enum(["user", "admin"]) }).parse(await req.json());
  await setUserRole(ctx.admin, ctx.userId, (await params).id, role);
  return ok({ updated: true });
});
