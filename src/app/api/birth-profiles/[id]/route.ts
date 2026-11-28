import { handler, ok } from "@/lib/security/http";
import { deleteProfile, getProfile, updateProfile } from "@/lib/data/profiles";

type P = { params: Promise<{ id: string }> };
export const GET = handler(async (_req: Request, { params }: P) => ok(await getProfile((await params).id)));
export const PATCH = handler(async (req: Request, { params }: P) => ok(await updateProfile((await params).id, await req.json())));
export const DELETE = handler(async (_req: Request, { params }: P) => {
  await deleteProfile((await params).id);
  return ok({ deleted: true });
});
