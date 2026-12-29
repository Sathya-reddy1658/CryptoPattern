import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { candleChunks, candles } from "@/db/schema";
import type { Candle, CandleInterval } from "@/lib/contracts";
import { toHttpError } from "../http";
import { fetchCandles } from "./exchange";

/** First full week of trading on the exchange, in Unix milliseconds. */
export const SYMBOLS = {
  BTCUSDT: 1503273600000,
  ETHUSDT: 1503273600000,
  SOLUSDT: 1597622400000,
  XRPUSDT: 1525651200000,
  ADAUSDT: 1524441600000,
} as const;
export type MarketSymbol = keyof typeof SYMBOLS;

const MINUTE = 60_000;
export const INTERVAL_MS: Record<CandleInterval, number> = {
  "15m": 15 * MINUTE,
  "1h": 60 * MINUTE,
  "4h": 240 * MINUTE,
  "1d": 1440 * MINUTE,
  "1w": 7 * 1440 * MINUTE,
};
export const CHUNK_CANDLES = 500;

/** Weekly candles open on Monday, but 1 January 1970 was a Thursday. */
const offset = (interval: CandleInterval) => (interval === "1w" ? 4 * 1440 * MINUTE : 0);

/** Cached history. Candles are fetched once in fixed blocks of 500; only blocks not finished yet are refreshed. */
export async function getCandles(
  symbol: MarketSymbol,
  interval: CandleInterval,
  from: number,
  to: number,
  now = Date.now(),
): Promise<Candle[]> {
  const step = INTERVAL_MS[interval];
  const chunkMs = CHUNK_CANDLES * step;
  const chunkOf = (t: number) => Math.floor((t - offset(interval)) / chunkMs) * chunkMs + offset(interval);
  const start = Math.max(from, SYMBOLS[symbol]);
  const end = Math.min(to, now);
  if (start >= end) return [];

  const db = getDb();
  const known = await db
    .select()
    .from(candleChunks)
    .where(
      and(
        eq(candleChunks.symbol, symbol),
        eq(candleChunks.interval, interval),
        gte(candleChunks.chunkStart, chunkOf(start)),
        lt(candleChunks.chunkStart, end),
      ),
    );
  const byStart = new Map(known.map((chunk) => [chunk.chunkStart, chunk]));

  const wanted: number[] = [];
  for (let chunk = chunkOf(start); chunk < end; chunk += chunkMs) {
    const seen = byStart.get(chunk);
    // An unfinished block is refreshed only when another candle has closed since the last fetch.
    const lastClose = Math.floor((now - offset(interval)) / step) * step + offset(interval);
    if (!seen || (!seen.complete && seen.fetchedAt.getTime() < lastClose)) wanted.push(chunk);
  }
  await Promise.all(
    wanted.map((chunk) =>
      fetchChunk(symbol, interval, chunk, now).catch((error: unknown) => {
        // Slightly old data is better than an error, if this block was fetched before.
        if (!byStart.has(chunk)) throw toHttpError(error);
      }),
    ),
  );

  return db
    .select({
      openTime: candles.openTime,
      open: candles.open,
      high: candles.high,
      low: candles.low,
      close: candles.close,
      volume: candles.volume,
    })
    .from(candles)
    .where(
      and(
        eq(candles.symbol, symbol),
        eq(candles.interval, interval),
        gte(candles.openTime, start),
        lt(candles.openTime, end),
      ),
    )
    .orderBy(asc(candles.openTime));
}

async function fetchChunk(symbol: MarketSymbol, interval: CandleInterval, chunkStart: number, now: number) {
  const step = INTERVAL_MS[interval];
  const chunkEnd = chunkStart + CHUNK_CANDLES * step;
  const closed = (await fetchCandles(symbol, interval, chunkStart, chunkEnd)).filter(
    (c) => c.openTime >= chunkStart && c.openTime + step <= now,
  );
  const complete = chunkEnd <= now;
  const fetchedAt = new Date(now);
  await getDb().transaction(async (tx) => {
    if (closed.length > 0)
      await tx
        .insert(candles)
        .values(closed.map((c) => ({ symbol, interval, ...c })))
        .onConflictDoNothing();
    await tx
      .insert(candleChunks)
      .values({ symbol, interval, chunkStart, complete, fetchedAt })
      .onConflictDoUpdate({
        target: [candleChunks.symbol, candleChunks.interval, candleChunks.chunkStart],
        set: { complete: sql`${candleChunks.complete} or excluded.complete`, fetchedAt },
      });
  });
}
