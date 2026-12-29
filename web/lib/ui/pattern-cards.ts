import "server-only";
import type { PatternCard } from "@/components/patterns/library";
import type { Locale } from "@/lib/contracts";
import summary from "@/study/summary.json";
import { getShape } from "./cases";
import { listPatterns } from "./content";
import { href } from "./i18n";

interface Row {
  studyId: string;
  patternName: string;
  sampleSize: number;
  successRate: number | null;
  failureRate: number | null;
  chanceRate: number | null;
  averageMoveAfterCosts: number | null;
  verdict: string;
}
const rows = new Map((summary.results as Row[]).map((r) => [r.studyId, r]));

/** Candles as two short paths, so 45 drawings stay small. */
function drawing(slug: string) {
  const s = getShape(slug);
  if (!s) return { up: "", down: "", lines: "" };
  const from = Math.max(0, s.patternCandles[0] - 8);
  const to = Math.min(s.candles.length, s.signalCandle + 7);
  const part = s.candles.slice(from, to);
  const low = Math.min(...part.map((c) => c.low));
  const high = Math.max(...part.map((c) => c.high));
  const slot = 160 / part.length;
  const y = (p: number) => Math.round((4 + ((high - p) / (high - low)) * 82) * 10) / 10;
  const n = (v: number) => Math.round(v * 10) / 10;
  const out = { up: "", down: "", lines: "" };
  part.forEach((c, i) => {
    const mid = (i + 0.5) * slot;
    const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
    out[c.close >= c.open ? "up" : "down"] += `M${n(mid - 0.5)} ${y(c.high)}h1V${y(c.low)}h-1zM${n(mid - slot * 0.34)} ${top}h${n(slot * 0.68)}V${n(Math.max(bottom, top + 1))}h-${n(slot * 0.68)}z`;
  });
  out.lines = s.lines.map((l) => `M${n((l.from[0] - from + 0.5) * slot)} ${y(l.from[1])}L${n((l.to[0] - from + 0.5) * slot)} ${y(l.to[1])}`).join("");
  return out;
}

const memo = new Map<Locale, PatternCard[]>();
export function patternCards(locale: Locale): PatternCard[] {
  const known = memo.get(locale);
  if (known) return known;
  const cards = listPatterns(locale).map(({ meta }) => {
    const r = rows.get(meta.studyId ?? "");
    return {
      slug: meta.slug,
      name: r?.patternName ?? meta.title.split(":")[0],
      href: href(locale, `/academy/patterns/${meta.slug}`),
      direction: meta.direction,
      kind: meta.kind,
      ...drawing(meta.slug),
      cases: r?.sampleSize ?? 0,
      worked: r?.successRate ?? null,
      failed: r?.failureRate ?? null,
      chance: r?.chanceRate ?? null,
      average: r?.averageMoveAfterCosts ?? null,
      few: !r || r.verdict === "too-few",
    };
  });
  memo.set(locale, cards);
  return cards;
}
