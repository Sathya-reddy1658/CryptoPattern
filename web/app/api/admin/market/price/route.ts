import { z } from "zod";
import { requireAdmin } from "@/server/admin/guard";
import { enforceLimit, HttpError, json, parse, route } from "@/server/http";
import { fetchLivePrice } from "@/server/market/exchange";
import { SYMBOL_LIST } from "@/server/market/symbols";

const query = z.object({ symbol: z.enum(SYMBOL_LIST) });

/** Live price of any coin a signal can use, for the "New signal" page. */
export const GET = route({ name: "admin-price", max: 120, windowSeconds: 60 }, async (req) => {
  const admin = await requireAdmin(req.headers);
  await enforceLimit({ name: "admin-price-user", max: 60, windowSeconds: 60 }, `user:${admin.id}`);
  const { symbol } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  const price = await fetchLivePrice(symbol);
  if (price === null) throw new HttpError(502, "MARKET_DATA_UNAVAILABLE", "The exchange is not answering.");
  return json({ symbol, price });
});
