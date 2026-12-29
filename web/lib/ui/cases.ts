import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ChartData } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import type { Ohlc } from "./chart";
import { shortDate, type Text } from "./i18n";

const parse = (file: string) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null);
// Each folder is written out in full, so the build packs that folder and not the whole project.
const readExample = (slug: string) => parse(path.join(process.cwd(), "study", "examples", `${slug}.json`));
const readShape = (slug: string) => parse(path.join(process.cwd(), "content", "shapes", `${slug}.json`));
const safe = (slug: string) => /^[\w-]+$/.test(slug);
const words = {
  entry: { en: "Entry", hinglish: "Entry" },
  stop: { en: "Stop", hinglish: "Stop" },
  target: { en: "Target", hinglish: "Target" },
};

interface RealCase {
  symbol: string;
  signalCandle: string;
  entry: number;
  target: number;
  stop: number;
  moveAfterCosts: number;
  candlesHeld: number;
  expected: "up" | "down";
  candles: (Ohlc & { openTime: number })[];
}
export interface CaseChart {
  chart: ChartData;
  moveAfterCosts: number;
  coin: string;
}

/** The latest real case of a pattern that worked or failed, from study/examples. */
export function realCase(slug: string, outcome: "failed" | "worked", locale: Locale): CaseChart | null {
  const c: RealCase | null = safe(slug) ? (readExample(slug)?.[outcome] ?? null) : null;
  if (!c) return null;
  const at = Math.max(0, c.candles.findIndex((k) => k.openTime === Date.parse(c.signalCandle.replace("Z", ":00Z"))));
  const coin = c.symbol.replace("USDT", "");
  const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  const when = shortDate(c.signalCandle.replace("Z", ":00Z"));
  return {
    coin,
    moveAfterCosts: c.moveAfterCosts,
    chart: {
      candles: c.candles.map(({ open, high, low, close }) => ({ open, high, low, close })),
      levels: [
        { price: c.target, label: money(c.target), tone: "up", from: at + 1 },
        { price: c.entry, label: money(c.entry), tone: "gold", from: at + 1 },
        { price: c.stop, label: money(c.stop), tone: "down", from: at + 1 },
      ],
      alt:
        locale === "en"
          ? `Real ${coin} candles from ${when}. Entry ${money(c.entry)}, stop ${money(c.stop)}, target ${money(c.target)}. The trade ${outcome}.`
          : `${when} ke asli ${coin} candles. Entry ${money(c.entry)}, stop ${money(c.stop)}, target ${money(c.target)}. Trade ${outcome === "failed" ? "fail hua" : "chala"}.`,
      tag: locale === "en" ? `Real ${coin} prices, ${when}` : `Asli ${coin} prices, ${when}`,
    },
  };
}

export interface Shape {
  slug: string;
  direction: "up" | "down" | "both";
  signalCandle: number;
  patternCandles: [number, number];
  candles: Ohlc[];
  parts: { candle: number; label: Text }[];
  lines: { from: [number, number]; to: [number, number] }[];
  levels: { entry: number; stop: number; target: number };
}

/** A name hangs under a low and stands over a high. Two on one candle take a side each, the wick keeping its own. */
export function hangs(s: Shape, part: Shape["parts"][number]): boolean {
  const same = s.parts.filter((o) => o.candle === part.candle);
  if (same.length > 1) return /wick/.test(part.label.en) !== same.some((o) => o.label.en.includes("upper"));
  const around = s.candles.slice(Math.max(0, part.candle - 3), part.candle + 4);
  const { high, low } = s.candles[part.candle];
  return high + low < around.reduce((sum, c) => sum + c.high + c.low, 0) / around.length;
}

/** The clean model drawing of a pattern, in made-up price units. */
export function getShape(slug: string): Shape | null {
  const raw = safe(slug) ? readShape(slug) : null;
  if (!raw) return null;
  return { ...raw, candles: (raw.candles as { o: number; h: number; l: number; c: number }[]).map((k) => ({ open: k.o, high: k.h, low: k.l, close: k.c })) };
}

export function shapeChart(slug: string, name: string, locale: Locale): ChartData {
  const s = getShape(slug);
  if (!s) throw new Error(`content/shapes/${slug}.json is missing`);
  return {
    candles: s.candles,
    lines: s.lines,
    marks: s.parts.map((p) => ({ at: p.candle, text: p.label[locale], below: s.candles[p.candle] && s.candles[p.candle].close < s.candles[Math.max(0, p.candle - 3)].close })),
    levels: [
      { price: s.levels.target, label: words.target[locale], tone: "up", from: s.signalCandle },
      { price: s.levels.entry, label: words.entry[locale], tone: "gold", from: s.signalCandle },
      { price: s.levels.stop, label: words.stop[locale], tone: "down", from: s.signalCandle },
    ],
    alt: locale === "en" ? `Model drawing of the pattern: ${name}.` : `Pattern ki model drawing: ${name}.`,
    tag: locale === "en" ? "Clean model, not real prices" : "Saaf model, asli prices nahi",
  };
}
