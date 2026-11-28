import { handler, ok } from "@/lib/security/http";
import { getReportView } from "@/lib/data/reports";

export const GET = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => ok(await getReportView((await params).id)));
