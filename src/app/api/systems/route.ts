import { handler, ok } from "@/lib/security/http";
import { SYSTEMS, FUTURE_SYSTEMS } from "@/modules/registry";

export const GET = handler(async () =>
  ok({
    systems: SYSTEMS.map((s) => ({ id: s.id, name: s.name, family: s.family, version: s.version, requires: s.requires, methodology: s.methodology })),
    catalogue: FUTURE_SYSTEMS,
  }),
);
