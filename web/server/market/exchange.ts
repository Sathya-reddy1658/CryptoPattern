import { z } from "zod";
import type { Candle, CandleInterval } from "@/lib/contracts";
import { env } from "../env";
import { HttpError } from "../http";

/*
 * The only place that talks to the exchange (Binance's public data address, no key).
 * To switch exchange, rewrite this file.
 */

/** The tracker also reads one-minute and one-second candles. */
export type ExchangeInterval = CandleInterval | "1m" | "1s";

export const EXCHANGE_MAX_CANDLES = 1000;

const digits = z.string().regex(/^-?\d+(\.\d+)?$/);
const row = z
  .tuple([z.number().int(), z.coerce.number(), z.coerce.number(), z.coerce.number(), z.coerce.number(), z.coerce.number()])
  .rest(z.unknown());
const ticker = z.object({ symbol: z.string(), lastPrice: digits, openPrice: digits });

async function ask(path: string, params: Record<string, string>, timeoutMs: number): Promise<unknown> {
  const url = new URL(path, env().MARKET_DATA_BASE_URL);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!response.ok) throw new Error(`Exchange answered ${response.status}`);
  return response.json();
}

/** Up to 1000 candles that open in [from, to), oldest first. Leave out `to` for "whatever comes next". */
export async function fetchCandles(
  symbol: string,
  interval: ExchangeInterval,
  from: number,
  to?: number,
  limit = EXCHANGE_MAX_CANDLES,
): Promise<Candle[]> {
  const end: Record<string, string> = to === undefined ? {} : { endTime: String(to - 1) };
  try {
    const rows = await ask("/api/v3/klines", { symbol, interval, startTime: String(from), ...end, limit: String(limit) }, 8_000);
    return z
      .array(row)
      .parse(rows)
      .map(([openTime, open, high, low, close, volume]) => ({ openTime, open, high, low, close, volume }));
  } catch (error) {
    console.error("Could not fetch candles:", error);
    throw new HttpError(502, "MARKET_DATA_UNAVAILABLE", "Price history is not available right now. Please try again.");
  }
}

/** Latest traded price as plain digits, or null if the exchange does not answer. */
export async function fetchLivePrice(symbol: string): Promise<string | null> {
  try {
    const latest = z
      .object({ symbol: z.literal(symbol), price: digits })
      .parse(await ask("/api/v3/ticker/price", { symbol }, 4_000));
    if (Number(latest.price) <= 0) throw new Error("Exchange sent an unusable price");
    return latest.price.includes(".") ? latest.price.replace(/\.?0+$/, "") : latest.price;
  } catch (error) {
    console.error(`No live price for ${symbol}:`, error);
    return null;
  }
}

/** Latest prices with the change over 24 hours. Throws if the exchange does not answer. */
export async function fetchTickers(symbols: readonly string[]) {
  const rows = z
    .array(ticker)
    .parse(await ask("/api/v3/ticker/24hr", { symbols: JSON.stringify(symbols), type: "MINI" }, 4_000));
  return rows
    .map((t) => ({ symbol: t.symbol, price: Number(t.lastPrice), change24h: Number(t.lastPrice) / Number(t.openPrice) - 1 }))
    .filter((t) => t.price > 0 && Number.isFinite(t.change24h));
}
