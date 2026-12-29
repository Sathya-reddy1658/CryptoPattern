import type { ChartData, Tone } from "@/components/chart/live-chart";
import { realCase } from "../cases";
import type { Ohlc } from "../chart";

/** The moving average of the closes, as a joined line. It starts at candle `n - 1`, the first one with enough closes behind it. */
export const average = (candles: Ohlc[], n: number, tone: Tone): NonNullable<ChartData["lines"]> => {
  const at = (i: number) => candles.slice(i - n + 1, i + 1).reduce((sum, c) => sum + c.close, 0) / n;
  return candles.slice(n).map((_, k) => ({ from: [k + n - 1, at(k + n - 1)], to: [k + n, at(k + n)], tone }));
};

/** Real candles of a tested case, from study/examples. The first and last are counted in. */
export const real = (slug: string, outcome: "failed" | "worked", from = 0, to = Infinity): Ohlc[] => {
  const found = realCase(slug, outcome, "en");
  if (!found) throw new Error(`study/examples/${slug}.json has no case that ${outcome}`);
  return found.chart.candles.slice(from, to + 1);
};

/** Every six 4-hour candles as one daily candle. The first one must open the day. */
export const days = (candles: Ohlc[]): Ohlc[] =>
  Array.from({ length: Math.floor(candles.length / 6) }, (_, k) => {
    const day = candles.slice(k * 6, k * 6 + 6);
    return { open: day[0].open, high: Math.max(...day.map((c) => c.high)), low: Math.min(...day.map((c) => c.low)), close: day[5].close };
  });

/** The trend rule of the study for every candle: close against the average of 20, and against the close 10 candles ago. Null while there are too few candles. */
export const trendOf = (candles: Ohlc[]): ("up" | "down" | "neither" | null)[] =>
  candles.map((c, i) => {
    if (i < 19) return null;
    const average = candles.slice(i - 19, i + 1).reduce((sum, k) => sum + k.close, 0) / 20;
    const before = candles[i - 10].close;
    return c.close > average && c.close > before ? "up" : c.close < average && c.close < before ? "down" : "neither";
  });
