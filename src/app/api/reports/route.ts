import { z } from "zod";
import { handler, ok } from "@/lib/security/http";
import { rateLimit, clientKey } from "@/lib/security/rate-limit";
import { createReport, listReports } from "@/lib/data/reports";

const body = z.object({
  profileId: z.string().uuid(),
  kind: z.enum(["natal", "yearly"]).default("natal"),
  targetYear: z.number().int().min(1800).max(2200).optional(),
  aiProvider: z.enum(["anthropic", "gemini", "openai"]).nullable().optional(),
});

export const GET = handler(async () => ok(await listReports()));
export const POST = handler(async (req: Request) => {
  rateLimit(`reports:${clientKey(req)}`, 5, 60_000);
  const b = body.parse(await req.json());
  return ok(await createReport(b.profileId, b), 201);
});
