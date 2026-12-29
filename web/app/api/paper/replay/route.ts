import { z } from "zod";
import type { ReplayResponse } from "@/lib/contracts";
import { requirePro } from "@/server/billing/access";
import { enforceLimit, json, parse, route } from "@/server/http";
import { SYMBOL_LIST } from "@/server/market/symbols";
import { replayDay } from "@/server/paper/replay";

const moment = z.coerce.number().int().positive().optional();
const query = z.object({ symbol: z.enum(SYMBOL_LIST), day: z.iso.date(), after: moment, until: moment });

export const GET = route({ name: "paper-replay-ip", max: 900, windowSeconds: 60 }, async (req) => {
  const user = await requirePro(req.headers);
  // Playing asks for up to four candles a second.
  await enforceLimit({ name: "paper-replay", max: 300, windowSeconds: 60 }, `user:${user.id}`);
  const { symbol, day, after, until } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  return json<ReplayResponse>(await replayDay(symbol, day, after, until));
});
