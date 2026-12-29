import type { Ohlc } from "./chart";

/** A pattern as whole numbers from 0 to 999, so 45 of them weigh little. The drawings are made from it in the browser. */
export interface Solid {
  /** Open, high, low, close of every candle, one after another. */
  c: number[];
  /** Trend lines: from candle, from price, to candle, to price. */
  l: number[];
}
export function pack(candles: Ohlc[], lines: { from: [number, number]; to: [number, number] }[], from: number): Solid {
  const [low, high] = [Math.min(...candles.map((c) => c.low)), Math.max(...candles.map((c) => c.high))];
  const n = (p: number) => Math.round(((p - low) / (high - low || 1)) * 999);
  return { c: candles.flatMap((c) => [n(c.open), n(c.high), n(c.low), n(c.close)]), l: lines.flatMap((l) => [l.from[0] - from, n(l.from[1]), l.to[0] - from, n(l.to[1])]) };
}

/** The flat drawing, on a sheet of 160 by 90. */
export function flatOf(s: Solid) {
  const slot = 640 / s.c.length;
  const y = (p: number) => Math.round((4 + (1 - p / 999) * 82) * 10) / 10;
  const n = (v: number) => Math.round(v * 10) / 10;
  const out = { up: "", down: "", lines: "" };
  for (let i = 0; i < s.c.length; i += 4) {
    const [o, h, l, c] = s.c.slice(i, i + 4);
    const mid = (i / 4 + 0.5) * slot;
    const [top, bottom] = [y(Math.max(o, c)), y(Math.min(o, c))];
    out[c >= o ? "up" : "down"] += `M${n(mid - 0.5)} ${y(h)}h1V${y(l)}h-1zM${n(mid - slot * 0.34)} ${top}h${n(slot * 0.68)}V${n(Math.max(bottom, top + 1))}h-${n(slot * 0.68)}z`;
  }
  for (let i = 0; i < s.l.length; i += 4) out.lines += `M${n((s.l[i] + 0.5) * slot)} ${y(s.l[i + 1])}L${n((s.l[i + 2] + 0.5) * slot)} ${y(s.l[i + 3])}`;
  return out;
}
