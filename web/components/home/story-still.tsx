import { barX, breakout, LEVELS, losing, setup, winning, type Bar } from "@/lib/ui/trade";

const X = (x: number) => (x + setup.length + 1) * 10;
const Y = (v: number) => (19.5 - v) * 14;

function Candles({ bars, from }: { bars: Bar[]; from: number }) {
  return bars.map((b, i) => (
    <g key={i} fill={b.close >= b.open ? "var(--up)" : "var(--down)"}>
      <rect x={X(from + i) - 0.6} y={Y(b.high)} width={1.2} height={Y(b.low) - Y(b.high)} />
      <rect x={X(from + i) - 3.3} y={Y(Math.max(b.open, b.close))} width={6.6} height={Math.max(1.5, Math.abs(Y(b.open) - Y(b.close)))} />
    </g>
  ));
}

function Ending({ bars, labels }: { bars: Bar[]; labels: Record<string, string> }) {
  return (
    <svg viewBox="0 0 440 290" className="w-full" aria-hidden>
      {(["entry", "stop", "tp1", "tp2", "tp3"] as const).map((k) => (
        <g key={k} fill={k === "entry" ? "var(--gold)" : k === "stop" ? "var(--down)" : "var(--up)"}>
          <rect x={X(-6)} y={Y(LEVELS[k]) - 0.5} width={440 - X(-6)} height={1} />
          <text x={438} y={Y(LEVELS[k]) - 4} textAnchor="end" fontSize={11} fontWeight={700}>
            {labels[k]}
          </text>
        </g>
      ))}
      <Candles bars={setup} from={barX(0)} />
      <Candles bars={[breakout]} from={0} />
      <Candles bars={bars} from={1} />
    </svg>
  );
}

/** Both endings as still charts: for reduced motion, for old phones without 3D, and before scripts load. */
export function StoryStill({ labels, alt }: { labels: Record<string, string>; alt: string }) {
  return (
    <div role="img" aria-label={alt} className="grid gap-6 md:grid-cols-2">
      <Ending bars={winning} labels={labels} />
      <Ending bars={losing} labels={labels} />
    </div>
  );
}
