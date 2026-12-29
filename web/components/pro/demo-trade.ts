import { breakout, losing, setup, winning, type Bar } from "@/lib/ui/trade";

/** The site's example trade in made-up Bitcoin prices: entry 60,000, stop 58,800, targets 61,200, 62,400 and 64,200. */
const price = (v: number) => 60_000 + (v - 9.4) * 500;
const priced = (b: Bar): Bar => ({ open: price(b.open), high: price(b.high), low: price(b.low), close: price(b.close) });

export const before = [...setup, breakout].map(priced);
export const won = [...before, ...winning.map(priced)];
export const lost = [...before, ...losing.map(priced)];
export const ENTRY = 60_000;
export const STOP = 58_800;
export const TARGETS = [61_200, 62_400, 64_200] as const;
/** Candle in which each thing happens, counted from the first candle. */
export const AT = { created: setup.length - 1, entry: setup.length + 1, tp1: before.length + 5, tp2: before.length + 10, tp3: before.length + 15, stopped: before.length + 5 };
export const text = (n: number) => Math.round(n).toLocaleString("en-US");
