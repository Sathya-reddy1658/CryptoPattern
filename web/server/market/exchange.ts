import { z } from "zod";
import type { Candle, CandleInterval } from "@/lib/contracts";
import { env } from "../env";
import { HttpError } from "../http";

const row = z
  .tuple([z.number().int(), z.coerce.number(), z.coerce.number(), z.coerce.number(), z.coerce.number(), z.coerce.number()])
  .rest(z.unknown());

export const EXCHANGE_MAX_CANDLES = 1000;

/*
 * The only place that talks to the exchange (Binance's public data address, no key).
 * To switch exchange, rewrite this file.
 */

const ticker = z.object({ symbol: z.string(), price: z.string().regex(/^\d+(\.\d+)?$/) });

/** Latest traded price as plain digits, or null if the exchange does not answer or does not know the pair. */
export async function fetchLivePrice(symbol: string): Promise<string | null> {
  const url = new URL("/api/v3/ticker/price", env().MARKET_DATA_BASE_URL);
  url.searchParams.set("symbol", symbol);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4_000), cache: "no-store" });
    if (!response.ok) throw new Error(`Exchange answered ${response.status}`);
    const latest = ticker.parse(await response.json());
    if (latest.symbol !== symbol || Number(latest.price) <= 0) throw new Error("Exchange sent an unusable price");
    return latest.price.includes(".") ? latest.price.replace(/\.?0+$/, "") : latest.price;
  } catch (error) {
    console.error(`No live price for ${symbol}:`, error);
    return null;
  }
}

export async function fetchCandles(
  symbol: string,
  interval: CandleInterval,
  from: number,
  to: number,
): Promise<Candle[]> {
  const url = new URL("/api/v3/klines", env().MARKET_DATA_BASE_URL);
  url.search = new URLSearchParams({
    symbol,
    interval,
    startTime: String(from),
    endTime: String(to - 1),
    limit: String(EXCHANGE_MAX_CANDLES),
  }).toString();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000), cache: "no-store" });
    if (!response.ok) throw new Error(`Exchange answered ${response.status}`);
    return z
      .array(row)
      .parse(await response.json())
      .map(([openTime, open, high, low, close, volume]) => ({ openTime, open, high, low, close, volume }));
  } catch (error) {
    console.error("Could not fetch candles:", error);
    throw new HttpError(502, "MARKET_DATA_UNAVAILABLE", "Price history is not available right now. Please try again.");
  }
}
