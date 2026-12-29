import type { PatternCopy } from "@/lib/ui/pattern-copy";
import { fill } from "@/lib/ui/fill";

interface Score {
  worked: number;
  chance: number;
  low: number;
  high: number;
  few: boolean;
}
/** The bar runs from 10% to 90%. Every tested range ends inside it or is cut at the end. */
const at = (rate: number) => Math.min(100, Math.max(0, ((rate - 0.1) / 0.8) * 100));

export const pointsFrom = (p: Pick<Score, "worked" | "chance">) => (p.worked - p.chance) * 100;
export function pointsText(p: Pick<Score, "worked" | "chance">, w: Pick<PatternCopy, "above" | "below" | "level">): string {
  const points = pointsFrom(p);
  const size = Math.abs(points).toFixed(1);
  return size === "0.0" ? w.level : fill(points > 0 ? w.above : w.below, { n: size });
}

/** What the result means, before any number. "Random" is entering at random moments with the same stop and target, as in the study. */
export function meaning(p: Score & { verdict: string }, w: Pick<PatternCopy, "means">): string {
  if (p.few) return w.means.few;
  if (p.verdict === "worse-than-chance") return w.means.worse;
  if (p.verdict === "better-than-chance") return w.means.better;
  const apart = p.low > p.chance || p.high < p.chance;
  if (Math.abs(pointsFrom(p)) < 3 && !apart) return w.means.same;
  return p.worked > p.chance ? w.means.maybeBetter : w.means.maybeWorse;
}

/** One result: the likely range as a band, the tested rate as a dot, chance as the gold line. */
export function Gauge({ p, className = "" }: { p: Score; className?: string }) {
  const good = p.worked > p.chance;
  return (
    <span aria-hidden className={`gauge ${className}`} data-few={p.few || undefined}>
      <span className="gauge-band" style={{ left: `${at(p.low)}%`, right: `${100 - at(p.high)}%` }} />
      <span className="gauge-gold" style={{ left: `${at(p.chance)}%` }} />
      <span className="gauge-dot" style={{ left: `${at(p.worked)}%`, background: good ? "var(--up)" : "var(--down)" }} />
    </span>
  );
}
