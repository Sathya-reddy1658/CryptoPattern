import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";

/** The made-up day of the leverage lesson, as one chart for all its scenes. A coin is bought at ₹100. */
const before = walkThrough([97.4, 98.6, 98, 99.4, 98.9, 100], 5, 14);
const fall = walkThrough([100, 101, 99.6, 98.8, 97.2, 97.9, 95], 4, 9);
const rise = walkThrough([95, 97.4, 96.8, 100.6, 104.5], 5, 21);
export const candles = [...before, ...fall, ...rise];
export const IN = before.length;
export const OUT = IN + fall.length;
export const [W, H, STEP] = [1000, 460, 1000 / candles.length];
export const yOf = (price: number) => 24 + ((105.4 - price) / 11.6) * (H - 48);
export const xOf = (i: number) => (i + 0.5) * STEP;

/** All candles of one direction up to a moment. The moment may lie inside a candle: that one is still being drawn. */
export function draw(up: boolean, till: number): string {
  let d = "";
  for (let i = 0; i < Math.min(candles.length, Math.ceil(till)); i++) {
    const c = candles[i];
    const part = Math.min(1, till - i);
    const close = c.open + (c.close - c.open) * part;
    if (close >= c.open !== up) continue;
    d += candlePath(xOf(i), STEP * 0.62, 1.8, { high: yOf(part < 1 ? Math.max(c.open, close) : c.high), low: yOf(part < 1 ? Math.min(c.open, close) : c.low), open: yOf(c.open), close: yOf(close) });
  }
  return d;
}

/** The part of the chart that the opening shows: the day until the trade is closed, with room for the price tag. */
export const near = { top: yOf(102), high: yOf(94.6) - yOf(102), wide: STEP * (OUT + 13) };

/** The price at a moment. */
export function priceAt(till: number): number {
  const i = Math.min(candles.length - 1, Math.max(0, Math.ceil(till) - 1));
  const c = candles[i];
  return c.open + (c.close - c.open) * Math.min(1, till - i);
}
export const lines = [96, 98, 100, 102, 104].map((p) => `M0 ${yOf(p)}H${W}`).join("");
