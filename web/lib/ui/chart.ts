import type { GameCandle } from "@/lib/contracts";

export type Ohlc = Pick<GameCandle, "open" | "high" | "low" | "close">;

export const VIEW_W = 400;

export interface ChartLayout {
  width: number;
  height: number;
  slot: number;
  body: number;
  x: (index: number) => number;
  y: (price: number) => number;
  min: number;
  max: number;
}

/** `after` leaves empty slots on the right, for the candle still to come. */
export function layoutChart(candles: Ohlc[], { height = 270, after = 0, include = [] as number[] } = {}): ChartLayout {
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  let max = Math.max(...highs, ...include);
  let min = Math.min(...lows, ...include);
  // Head-room for the hidden candle, sized from the visible ones so it gives nothing away.
  const typical = candles.reduce((s, c) => s + (c.high - c.low), 0) / candles.length;
  const pad = after ? Math.max((max - min) * 0.1, typical * 1.2) : (max - min) * 0.06;
  max += pad;
  min -= pad;
  const slot = VIEW_W / (candles.length + after);
  return {
    width: VIEW_W,
    height,
    slot,
    body: slot * 0.64,
    min,
    max,
    x: (i) => (i + 0.5) * slot,
    y: (p) => Math.min(height - 3, Math.max(3, ((max - p) / (max - min)) * height)),
  };
}

export const isUp = (c: Ohlc) => c.close >= c.open;

/** Top and height of the body, never thinner than a visible line. */
export function bodyBox(c: Ohlc, l: ChartLayout) {
  const top = l.y(Math.max(c.open, c.close));
  const bottom = l.y(Math.min(c.open, c.close));
  return { top, height: Math.max(2.5, bottom - top) };
}
