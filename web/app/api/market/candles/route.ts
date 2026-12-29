import { z } from "zod";
import type { CandleInterval, CandlesResponse } from "@/lib/contracts";
import { HttpError, json, parse, route } from "@/server/http";
import { getCandles, INTERVAL_MS } from "@/server/market/candles";
import { SYMBOL_LIST } from "@/server/market/symbols";

const MAX_CANDLES = 1500;
const time = z.string().regex(/^\d{1,14}$/, "must be Unix milliseconds").transform(Number);
const query = z.object({
  symbol: z.enum(SYMBOL_LIST),
  interval: z.enum(Object.keys(INTERVAL_MS) as [CandleInterval]),
  from: time,
  to: time,
});

export const GET = route({ name: "candles", max: 300, windowSeconds: 60 }, async (req) => {
  const { symbol, interval, from, to } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  if (from >= to) throw new HttpError(400, "BAD_REQUEST", "from must be before to.");
  if (to - from > MAX_CANDLES * INTERVAL_MS[interval])
    throw new HttpError(400, "BAD_REQUEST", `Ask for at most ${MAX_CANDLES} candles at a time.`);
  const candles = await getCandles(symbol, interval, from, to);
  return json<CandlesResponse>(
    { symbol, interval, candles },
    { headers: { "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600" } },
  );
});
