import type { Candle } from "@/lib/contracts";

export interface Level {
  label: string;
  price: number;
  color: string;
}

export const levelsOf = (entry: string, stop: string, targets: readonly string[]): Level[] =>
  [
    { label: "Entry", price: Number(entry), color: "#1d4ed8" },
    { label: "Stop", price: Number(stop), color: "#b91c1c" },
    ...targets.map((t, i) => ({ label: `TP${i + 1}`, price: Number(t), color: "#15803d" })),
  ].filter((l) => l.price > 0);

const W = 640;
const H = 320;
const RIGHT = 120;

/** Simple candle chart with price lines, drawn as SVG so it needs no library. */
export function Chart({ candles, levels, label }: { candles: Candle[]; levels: Level[]; label: string }) {
  if (candles.length === 0) return <p>No candles to show.</p>;
  const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels.map((l) => l.price)];
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const y = (price: number) => 10 + ((max - price) / (max - min || 1)) * (H - 20);
  const slot = (W - RIGHT) / candles.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full border border-neutral-300 bg-white">
      {candles.map((c, i) => {
        const x = slot * (i + 0.5);
        const color = c.close >= c.open ? "#15803d" : "#b91c1c";
        return (
          <g key={c.openTime} stroke={color} fill={c.close >= c.open ? "#fff" : color}>
            <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} />
            <rect
              x={x - slot * 0.35}
              width={slot * 0.7}
              y={y(Math.max(c.open, c.close))}
              height={Math.max(1, Math.abs(y(c.open) - y(c.close)))}
            />
          </g>
        );
      })}
      {levels.map((l) => (
        <g key={l.label}>
          <line x1={0} x2={W - RIGHT} y1={y(l.price)} y2={y(l.price)} stroke={l.color} strokeDasharray="6 4" strokeWidth={1.5} />
          <text x={W - RIGHT + 4} y={y(l.price) + 5} fontSize={14} fill={l.color}>
            {l.label} {l.price}
          </text>
        </g>
      ))}
    </svg>
  );
}
