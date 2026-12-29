import type { Candle } from "@/lib/contracts";
import type { CandleSource, Step } from "./engine";

/** Candles that open in [from, to), oldest first, at most `limit` or 1000. Without `to`: whatever comes next. */
export type FetchCandles = (symbol: string, interval: Step, from: number, to?: number, limit?: number) => Promise<Candle[]>;

/*
 * Past candles for paper trades. Finished blocks never change, so they are kept in memory: a hundred trades with the same
 * stop on Bitcoin cost one question, not a hundred.
 */
const STEP: Record<Step, number> = { "1h": 3_600_000, "1m": 60_000, "1s": 1_000 };
const BLOCK: Record<Step, number> = { "1h": 500 * STEP["1h"], "1m": STEP["1h"], "1s": STEP["1m"] };
/** A block is kept only when it ended this long ago, so a candle the exchange published late is never missed. */
const FINAL_MS = 60_000;
const PAGE = 1000;
const MAX_BLOCKS = 3_000;

/** `now` is the exchange's time, as well as it is known. */
export function createCandles(fetchCandles: FetchCandles, now = () => Date.now()) {
  const blocks = new Map<string, Promise<Candle[]>>();

  async function fetchAll(symbol: string, interval: Step, from: number, to: number) {
    const all: Candle[] = [];
    const page = PAGE * STEP[interval];
    for (let start = from; start < to; start += page)
      all.push(...(await fetchCandles(symbol, interval, start, Math.min(to, start + page))));
    return all;
  }

  function finished(symbol: string, interval: Step, start: number) {
    const key = `${symbol}|${interval}|${start}`;
    const known = blocks.get(key);
    if (known) return known;
    const fresh = fetchAll(symbol, interval, start, start + BLOCK[interval]);
    blocks.set(key, fresh);
    if (blocks.size > MAX_BLOCKS) blocks.delete(blocks.keys().next().value!);
    // An error or an empty answer is asked again next time.
    fresh.then(
      (list) => list.length === 0 && blocks.delete(key),
      () => blocks.delete(key),
    );
    return fresh;
  }

  /** `recent` keeps answers for candles that are still coming in, for the length of one request. */
  function source(symbol: string, recent = new Map<string, Promise<Candle[]>>()): CandleSource {
    return {
      async range(interval, from, to) {
        const size = BLOCK[interval];
        const parts: Promise<Candle[]>[] = [];
        for (let start = Math.floor(from / size) * size; start < to; start += size) {
          if (start + size + FINAL_MS <= now()) parts.push(finished(symbol, interval, start));
          else {
            const [a, b] = [Math.max(from, start), Math.min(to, start + size)];
            const key = `${symbol}|${interval}|${a}|${b}`;
            if (!recent.has(key)) recent.set(key, fetchAll(symbol, interval, a, b));
            parts.push(recent.get(key)!);
          }
        }
        return (await Promise.all(parts)).flat().filter((c) => c.openTime >= from && c.openTime < to);
      },
      next: async (interval, from) => (await fetchCandles(symbol, interval, from, undefined, 1))[0] ?? null,
    };
  }

  return { source, clear: () => blocks.clear() };
}
