import { handler, ok } from "@/lib/security/http";
import { advanceReportJob } from "@/lib/data/reports";

export const maxDuration = 60;
export const POST = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => ok(await advanceReportJob((await params).id)));
