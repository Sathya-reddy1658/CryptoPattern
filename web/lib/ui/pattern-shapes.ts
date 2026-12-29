import type { Ohlc } from "./chart";

/**
 * Teaching drawings of each pattern, on a made-up 0 to 100 scale.
 * These are diagrams, not market data, and the page says so.
 */
export interface PatternShape {
  lead: Ohlc[];
  core: Ohlc[];
  worked: Ohlc[];
  failed: Ohlc[];
}

const c = (open: number, high: number, low: number, close: number): Ohlc => ({ open, high, low, close });

/** A run of candles from one price to another, with small natural-looking wobble. */
function run(from: number, to: number, n: number): Ohlc[] {
  const step = (to - from) / n;
  return Array.from({ length: n }, (_, i) => {
    const pull = n > 3 && i === Math.floor(n / 2) ? -0.55 : 1.18;
    const open = from + step * i + (i % 2 ? step * 0.12 : 0);
    const close = open + step * pull;
    const w = Math.abs(step) * (0.35 + (i % 3) * 0.18) + 0.8;
    return c(open, Math.max(open, close) + w, Math.min(open, close) - w * 0.9, close);
  });
}

function build(from: number, core: Ohlc[], direction: 1 | -1, leadLength = 5): PatternShape {
  const end = core[core.length - 1].close;
  return {
    lead: run(from, core[0].open, leadLength),
    core,
    worked: run(end, end + 26 * direction, 4),
    failed: run(end, end - 22 * direction, 4),
  };
}

const shapes: Record<string, PatternShape> = {
  hammer: build(78, [c(44, 46, 26, 45.5)], 1),
  "inverted-hammer": build(78, [c(40, 59, 38.5, 42)], 1),
  "hanging-man": build(28, [c(66, 67, 46, 64)], -1),
  "shooting-star": build(28, [c(64, 84, 62.5, 62.8)], -1),
  doji: build(30, [c(62, 72, 52, 62.4)], -1),
  "bullish-engulfing": build(76, [c(46, 48, 39, 41), c(39.5, 55, 37.5, 53)], 1),
  "bearish-engulfing": build(28, [c(60, 67, 58.5, 65), c(66.5, 69, 51, 53)], -1),
  "morning-star": build(80, [c(56, 57.5, 40, 42), c(39, 42, 34, 40), c(42, 57, 41, 55)], 1),
  "evening-star": build(24, [c(48, 64, 46.5, 62), c(65, 70, 62, 64), c(62, 63, 47, 49)], -1),
  "piercing-line": build(80, [c(58, 59.5, 42, 44), c(40, 54.5, 38, 53)], 1),
  "dark-cloud-cover": build(24, [c(46, 61.5, 44.5, 60), c(64, 66, 49.5, 51)], -1),
  "three-white-soldiers": build(66, [c(30, 41, 28.5, 40), c(37, 50, 36, 49), c(46, 59, 45, 58)], 1),
  "three-black-crows": build(34, [c(72, 73.5, 61, 62), c(65, 66, 52, 53), c(56, 57, 43, 44)], -1),
  "double-top": build(24, [...run(48, 70, 3), ...run(70, 52, 3), ...run(52, 70, 3), ...run(70, 48, 4)], -1, 4),
  "double-bottom": build(80, [...run(54, 32, 3), ...run(32, 50, 3), ...run(50, 32, 3), ...run(32, 54, 4)], 1, 4),
};

export const patternShape = (slug: string): PatternShape | null => shapes[slug] ?? null;
