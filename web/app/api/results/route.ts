import { z } from "zod";
import type { ResultsResponse } from "@/lib/contracts";
import { json, parse, route } from "@/server/http";
import { getResults } from "@/server/signals/results";
import { requireSignalsOn } from "@/server/signals/switch";
import { keepFresh, lastChecked } from "@/server/signals/tracker";

const query = z.object({ range: z.enum(["30", "90", "all"]).default("all") });

/** The same for everyone, so it may be cached for a minute. */
export const GET = route({ name: "results", max: 120, windowSeconds: 60 }, async (req) => {
  const { range } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  await requireSignalsOn();
  await keepFresh();
  const checkedAt = await lastChecked();
  return json<ResultsResponse>(
    { ...(await getResults(range)), checkedAt: checkedAt?.toISOString() ?? null },
    { headers: { "cache-control": "public, max-age=30, s-maxage=60" } },
  );
});
