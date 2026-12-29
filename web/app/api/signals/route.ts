import { z } from "zod";
import type { SignalsResponse } from "@/lib/contracts";
import { json, parse, route } from "@/server/http";
import { SYMBOL_LIST } from "@/server/market/symbols";
import { getUser } from "@/server/session";
import { requireSignalsOn } from "@/server/signals/switch";
import { keepFresh, lastChecked } from "@/server/signals/tracker";
import { listSignals, viewerFor } from "@/server/signals/view";

const query = z.object({
  status: z.enum(["waiting", "active", "closed"]).optional(),
  symbol: z.enum(SYMBOL_LIST).optional(),
  direction: z.enum(["long", "short"]).optional(),
  cursor: z.string().regex(/^[1-9]\d{0,8}$/, "use nextCursor from the page before").transform(Number).optional(),
});

/** The answer depends on who asks, so it is never stored by a browser or a shared cache. */
export const GET = route({ name: "signals", max: 300, windowSeconds: 60 }, async (req) => {
  const filters = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  await requireSignalsOn();
  const viewer = await viewerFor(await getUser(req.headers));
  await keepFresh();
  const checkedAt = await lastChecked();
  return json<SignalsResponse>({ ...(await listSignals(filters, viewer)), checkedAt: checkedAt?.toISOString() ?? null });
});
