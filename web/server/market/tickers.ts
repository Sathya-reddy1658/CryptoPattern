import { inArray, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { tickers } from "@/db/schema";
import type { TickersResponse } from "@/lib/contracts";
import { claimJob } from "../jobs";
import { fetchTickers } from "./exchange";
import { coinOf, TICKER_SYMBOLS } from "./symbols";

const REFRESH_SECONDS = 15;
const STALE_MS = 60_000;

async function refresh() {
  const rows = (await fetchTickers(TICKER_SYMBOLS)).map((t) => ({ ...t, fetchedAt: new Date() }));
  if (rows.length === 0) return;
  await getDb()
    .insert(tickers)
    .values(rows)
    .onConflictDoUpdate({
      target: tickers.symbol,
      set: { price: sql`excluded.price`, change24h: sql`excluded.change_24h`, fetchedAt: sql`excluded.fetched_at` },
    });
}

/** Prices for the ticker bar. However many people watch, the exchange is asked once every 15 seconds at most. */
export async function getTickers(now = () => Date.now()): Promise<TickersResponse> {
  if (await claimJob("tickers", REFRESH_SECONDS))
    await refresh().catch((error: unknown) => console.error("Ticker prices not refreshed:", error));
  const saved = await getDb().select().from(tickers).where(inArray(tickers.symbol, TICKER_SYMBOLS));
  const bySymbol = new Map(saved.map((t) => [t.symbol, t]));
  const rows = TICKER_SYMBOLS.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  // The oldest price decides, so one stuck coin is never shown as live.
  const oldest = rows.length ? Math.min(...rows.map((t) => t.fetchedAt.getTime())) : null;
  return {
    tickers: rows.map(({ symbol, price, change24h }) => ({ symbol, coin: coinOf(symbol), price, change24h })),
    updatedAt: oldest === null ? null : new Date(oldest).toISOString(),
    stale: oldest === null || now() - oldest > STALE_MS,
  };
}
