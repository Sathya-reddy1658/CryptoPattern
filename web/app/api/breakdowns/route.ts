import { z } from "zod";
import type { BreakdownsResponse } from "@/lib/contracts";
import { listBreakdowns } from "@/server/breakdowns/breakdowns";
import { json, parse, route } from "@/server/http";
import { getUser } from "@/server/session";
import { requireSignalsOn } from "@/server/signals/switch";
import { viewerFor } from "@/server/signals/view";

const query = z.object({
  cursor: z
    .string()
    .regex(/^\d{1,14}_[0-9a-f-]{36}$/, "use nextCursor from the page before")
    .transform((v) => ({ publishedAt: new Date(Number(v.split("_")[0])), id: v.split("_")[1] }))
    .refine((c) => z.uuid().safeParse(c.id).success, "use nextCursor from the page before")
    .optional(),
});

export const GET = route({ name: "breakdowns", max: 300, windowSeconds: 60 }, async (req) => {
  const { cursor } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  await requireSignalsOn();
  return json<BreakdownsResponse>(await listBreakdowns(await viewerFor(await getUser(req.headers)), cursor));
});
