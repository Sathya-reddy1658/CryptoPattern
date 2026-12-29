import type { Ohlc } from "@/lib/ui/chart";
import { candlePath } from "../kit/frame";

/** Turns a price into a height inside a picture. */
export const scaleY = (low: number, high: number, tall: number, pad = 12) => (p: number) => pad + ((high - p) / (high - low)) * (tall - 2 * pad);

/** Candles of a picture, as two paths. */
export function Bars({ of, x, y, w = 8, wick = 1.5, from = 0 }: { of: Ohlc[]; x: (i: number) => number; y: (p: number) => number; w?: number; wick?: number; from?: number }) {
  const draw = (up: boolean) => of.map((c, i) => (c.close >= c.open === up ? candlePath(x(i + from), w, wick, { high: y(c.high), low: y(c.low), open: y(c.open), close: y(c.close) }) : "")).join("");
  return (
    <>
      <path d={draw(true)} fill="var(--up)" />
      <path d={draw(false)} fill="var(--down)" />
    </>
  );
}

/** A line through points, one per step. */
export const lineOf = (ys: number[], x: (i: number) => number) => ys.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${v.toFixed(1)}`).join("");

/** The average of the last `n` closes, from the first candle that has enough of them. */
export const averageOf = (of: Ohlc[], n: number) => of.slice(n - 1).map((_, i) => of.slice(i, i + n).reduce((a, c) => a + c.close, 0) / n);
