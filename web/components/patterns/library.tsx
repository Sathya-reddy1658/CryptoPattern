export interface PatternCard {
  slug: string;
  name: string;
  href: string;
  direction: "bullish" | "bearish" | "neutral";
  kind: "candlestick" | "chart";
  up: string;
  down: string;
  lines: string;
  cases: number;
  worked: number | null;
  failed: number | null;
  chance: number | null;
  average: number | null;
  few: boolean;
}
export interface LibraryWords {
  search: string;
  all: string;
  bullish: string;
  bearish: string;
  neutral: string;
  candlestick: string;
  chart: string;
  above: string;
  below: string;
  few: string;
  cases: string;
  worked: string;
  failed: string;
  chance: string;
  average: string;
  compare: string;
  pickOne: string;
  clear: string;
  none: string;
  direction: string;
  kind: string;
  result: string;
}
export function Shape({ p, className = "" }: { p: Drawing; className?: string }) {
  return (
    <svg viewBox="0 0 160 90" aria-hidden preserveAspectRatio="none" className={`pattern-shape ${className}`}>
      <path d={p.up} fill="var(--up)" />
      <path d={p.down} fill="var(--down)" />
      <path d={p.lines} stroke="var(--gold)" strokeWidth={1.4} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
type Drawing = { up: string; down: string; lines: string };
