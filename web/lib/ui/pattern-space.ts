import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/contracts";
import { getShape } from "./cases";
import { listPatterns } from "./content";
import { href } from "./i18n";
import { patternCards } from "./pattern-cards";
import { patternSays } from "./pattern-says";
import { patternWhat } from "./pattern-what";
import { swarm } from "./swarm";

/** One pattern in the gallery: what it is called, how it scored, and where it floats. */
export interface Star {
  slug: string;
  name: string;
  /** What happened between buyers and sellers, in one plain sentence. */
  says: string;
  /** What the shape is, in one plain sentence. */
  what: string;
  href: string;
  direction: "bullish" | "bearish" | "neutral";
  kind: "candlestick" | "chart";
  cases: number;
  worked: number;
  failed: number;
  chance: number;
  average: number;
  /** The range the true rate probably sits in, from the study file. */
  low: number;
  high: number;
  few: boolean;
  verdict: string;
  /** Where it floats, in percent of the sky: wide screens, phones, and the height that both share. */
  x: number;
  xs: number;
  y: number;
}
/** Candles as whole numbers from 0 to 999, four per candle: open, high, low, close. */
export interface PackedShape {
  c: number[];
  l: [number, number, number, number][];
  /** The candles that are the pattern, when it is only a few of them. The road around them stays dimmer. */
  p?: [number, number];
}

const readResult = (id: string) => {
  const file = path.join(process.cwd(), "study", "results", `${id}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { successRate95?: [number, number]; verdict?: string }) : null;
};

const memo = new Map<Locale, Star[]>();
export function patternStars(locale: Locale): Star[] {
  const known = memo.get(locale);
  if (known) return known;
  const ids = new Map(listPatterns(locale).map((d) => [d.meta.slug, d.meta.studyId ?? ""]));
  const tested = patternCards(locale).flatMap((p) => {
    if (p.worked === null || p.failed === null || p.chance === null || p.average === null) return [];
    const study = readResult(ids.get(p.slug) ?? "");
    const [low, high] = study?.successRate95 ?? [p.worked, p.worked];
    return [{ slug: p.slug, name: p.name, says: patternSays[p.slug][locale], what: patternWhat[p.slug][locale], href: href(locale, `/academy/patterns/${p.slug}`), direction: p.direction, kind: p.kind, cases: p.cases, worked: p.worked, failed: p.failed, chance: p.chance, average: p.average, low, high, few: p.few, verdict: study?.verdict ?? "too-few" }];
  });
  const spots = swarm(tested.map((p) => (p.worked - p.chance) * 100));
  const stars = tested.map((p, i) => ({ ...p, ...spots[i] }));
  memo.set(locale, stars);
  return stars;
}

/** The part of the drawing worth showing: the pattern, a little road before it and the first candles after. */
function cut(slug: string) {
  const s = getShape(slug)!;
  const from = Math.max(0, s.patternCandles[0] - 8);
  const candles = s.candles.slice(from, Math.min(s.candles.length, s.signalCandle + 7));
  const low = Math.min(...candles.map((c) => c.low));
  const high = Math.max(...candles.map((c) => c.high));
  const at = (p: number) => Math.round(((p - low) / (high - low)) * 999);
  const [first, last] = s.patternCandles;
  const few: [number, number] | undefined = last - first < 3 ? [first - from, last - from] : undefined;
  return { candles, few, lines: s.lines.map((l) => [l.from[0] - from, at(l.from[1]), l.to[0] - from, at(l.to[1])] as [number, number, number, number]), at };
}
const slugs = () => listPatterns("en").map((d) => d.meta.slug);

/** All 45 for the 3D sky, in one small file the browser keeps. */
export const packedShapes = (): Record<string, PackedShape> =>
  Object.fromEntries(
    slugs().map((slug) => {
      const { candles, lines, at, few } = cut(slug);
      return [slug, { p: few, c: candles.flatMap((c) => [at(c.open), at(c.high), at(c.low), at(c.close)]), l: lines }];
    }),
  );

/** The same 45 as flat drawings, so pages can point at them instead of carrying them. */
export function shapeSprite(): string {
  const n = (v: number) => String(Math.round(v * 10) / 10);
  const symbols = slugs().map((slug) => {
    const { candles, lines, at, few } = cut(slug);
    const slot = 160 / candles.length;
    const y = (v: number) => 4 + (1 - v / 999) * 82;
    const paint = { up: "", down: "" };
    const road = { up: "", down: "" };
    candles.forEach((c, i) => {
      const mid = (i + 0.5) * slot;
      const [top, bottom] = [y(at(Math.max(c.open, c.close))), y(at(Math.min(c.open, c.close)))];
      const wick = Math.min(0.7, slot * 0.12);
      (few && (i < few[0] || i > few[1]) ? road : paint)[c.close >= c.open ? "up" : "down"] += `M${n(mid - wick / 2)} ${n(y(at(c.high)))}h${n(wick)}V${n(y(at(c.low)))}h-${n(wick)}zM${n(mid - slot * 0.25)} ${n(top)}h${n(slot * 0.5)}V${n(Math.max(bottom, top + 1))}h-${n(slot * 0.5)}z`;
    });
    const line = lines.map((l) => `M${n((l[0] + 0.5) * slot)} ${n(y(l[1]))}L${n((l[2] + 0.5) * slot)} ${n(y(l[3]))}`).join("");
    return `<symbol id="${slug}" viewBox="0 0 160 90">${few ? `<g opacity=".45"><path d="${road.up}" fill="#19f58c"/><path d="${road.down}" fill="#ff4a68"/></g>` : ""}<path d="${paint.up}" fill="#19f58c"/><path d="${paint.down}" fill="#ff4a68"/>${line && `<path d="${line}" stroke="#c3b3ff" stroke-width="1.2" fill="none"/>`}</symbol>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>`;
}
