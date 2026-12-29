import type { Ohlc } from "./chart";
import { seeded } from "./random";

/** Everything one pattern page needs to build its scene. Candles run from a little before the pattern to the signal. */
export interface StageData {
  slug: string;
  name: string;
  /** open, high, low, close, four numbers per candle. */
  packed: number[];
  /** First candle of the pattern itself. */
  start: number;
  lines: [number, number, number, number][];
  levels: { entry: number; stop: number; target: number };
  /** One label each. Two on the same candle are two parts, told one after the other. */
  parts: { at: number; text: string; below: boolean; /** Where the name belongs, when it is not the candle. */ price?: number }[];
  cases: number;
  worked: number;
  failed: number;
  chance: number;
}

export const unpack = (packed: number[]): Ohlc[] => Array.from({ length: packed.length / 4 }, (_, i) => ({ open: packed[i * 4], high: packed[i * 4 + 1], low: packed[i * 4 + 2], close: packed[i * 4 + 3] }));

/** Model candles from the entry to the target or to the stop. Drawn, not measured: pages label them as a model. */
export function ending({ slug, levels, packed }: Pick<StageData, "slug" | "levels" | "packed">, to: "target" | "stop"): Ohlc[] {
  const { entry } = levels;
  const goal = levels[to];
  const count = to === "target" ? 12 : 8;
  const random = seeded([...slug, ...to].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7));
  const noise = Math.abs(levels.target - entry) * 0.09;
  // A failing trade usually looks fine for a moment.
  const hope = to === "stop" ? (levels.target - entry) * 0.16 : 0;
  const [low, high] = [Math.min(levels.stop, levels.target), Math.max(levels.stop, levels.target)];
  const inside = (p: number) => Math.min(high, Math.max(low, p));
  let open = packed[packed.length - 1];
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / count;
    const close = i === count - 1 ? goal : inside(entry + (goal - entry) * t ** 1.25 + hope * Math.sin(Math.min(1, t * 1.9) * Math.PI) + (random() - 0.5) * noise * 2);
    const c = { open, close, high: inside(Math.max(open, close) + random() * noise * 0.7), low: inside(Math.min(open, close) - random() * noise * 0.7) };
    open = close;
    return c;
  });
}

/** The price inside a candle while it forms: a green one dips first, a red one jumps first. */
export function forming(c: Ohlc, t: number): { price: number; high: number; low: number } {
  const path = c.close >= c.open ? [c.open, c.low, c.high, c.close] : [c.open, c.high, c.low, c.close];
  const at = Math.min(2.9999, Math.max(0, t * 3));
  const leg = Math.floor(at);
  const price = path[leg] + (path[leg + 1] - path[leg]) * (at - leg);
  const seen = [...path.slice(0, leg + 1), price];
  return { price, high: Math.max(...seen), low: Math.min(...seen) };
}
