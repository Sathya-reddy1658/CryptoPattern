import type { Ohlc } from "./chart";
import { seeded } from "./random";

/** Invented candles through the given turning points. Same points, same candles. Always shown as an example. */
export function walkThrough(points: number[], perLeg = 5, seed = 7): Ohlc[] {
  const rand = seeded(seed);
  const span = Math.max(...points) - Math.min(...points) || 1;
  const out: Ohlc[] = [];
  let last = points[0];
  for (let k = 1; k < points.length; k++) {
    for (let i = 1; i <= perLeg; i++) {
      const goal = points[k - 1] + ((points[k] - points[k - 1]) * i) / perLeg;
      const close = i === perLeg ? points[k] : goal + (rand() - 0.5) * span * 0.09;
      const wick = () => rand() * span * 0.045;
      out.push({ open: last, close, high: Math.max(last, close) + wick(), low: Math.min(last, close) - wick() });
      last = close;
    }
  }
  return out;
}
