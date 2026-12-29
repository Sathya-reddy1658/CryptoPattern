import type { ReactNode } from "react";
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

/** The scale that holds all these candles, with a little room. */
export const fit = (of: Ohlc[], tall: number, room = 0.06) => {
  const [low, high] = [Math.min(...of.map((c) => c.low)), Math.max(...of.map((c) => c.high))];
  return scaleY(low - (high - low) * room, high + (high - low) * room, tall);
};

type At = { x: (i: number) => number; y: (p: number) => number };
/** A chart as wide as its place. The first `n` candles are drawn, and `slots` places are kept free for all of them. */
export function Plot({ of, n = of.length, slots = of.length, tall = 320, y = fit(of, tall), wick = 2, alt, back, front }: { of: Ohlc[]; n?: number; slots?: number; tall?: number; y?: At["y"]; wick?: number; alt: string; back?: (at: At) => ReactNode; front?: (at: At) => ReactNode }) {
  const step = 616 / slots;
  const x = (i: number) => 2 + (i + 0.5) * step;
  return (
    <svg className="plot" viewBox={`0 0 620 ${tall}`} preserveAspectRatio="none" role="img" aria-label={alt}>
      {back?.({ x, y })}
      <Bars of={of.slice(0, n)} x={x} y={y} w={step * 0.62} wick={wick} />
      {front?.({ x, y })}
    </svg>
  );
}

/** A line that keeps its thickness when the chart is stretched. */
export const Rule = ({ d, ink = "var(--gold)", dashed = false }: { d: string; ink?: string; dashed?: boolean }) => <path d={d} fill="none" stroke={ink} strokeWidth={3} strokeDasharray={dashed ? "7 6" : undefined} vectorEffect="non-scaling-stroke" />;
/** A dot that stays round when the chart is stretched. */
export const Dot = ({ x, y, ink = "#f6f1e8" }: { x: number; y: number; ink?: string }) => <path d={`M${x} ${y}h0.01`} stroke={ink} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />;

/** Peaks and valleys: a high above, or a low below, all `n` neighbours on each side. */
export const swings = (of: Ohlc[], n: number) =>
  of.flatMap((c, i) => {
    const near = of.slice(Math.max(0, i - n), i + n + 1).filter((k) => k !== c);
    if (near.length < n * 2) return [];
    return [...(near.every((k) => c.high > k.high) ? [{ at: i, price: c.high, peak: true }] : []), ...(near.every((k) => c.low < k.low) ? [{ at: i, price: c.low, peak: false }] : [])];
  });
