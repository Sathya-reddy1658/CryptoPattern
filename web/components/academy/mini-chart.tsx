import type { CSSProperties } from "react";
import { seeded } from "@/lib/ui/random";
import { walkThrough } from "@/lib/ui/walk";

/** A small chart that belongs to one lesson only. The candles hop when the card is touched. */
export function MiniChart({ seed, gold = false, className = "" }: { seed: number; gold?: boolean; className?: string }) {
  const rand = seeded(seed * 97 + 11);
  const points = [50];
  for (let i = 0; i < 4; i++) points.push(points[i] + (i % 2 ? -1 : 1) * (8 + rand() * 26) + 4);
  const candles = walkThrough(points, 4, seed + 40);
  const low = Math.min(...candles.map((c) => c.low));
  const high = Math.max(...candles.map((c) => c.high));
  const y = (p: number) => 4 + ((high - p) / (high - low)) * 72;
  return (
    <svg viewBox="0 0 160 80" preserveAspectRatio="none" aria-hidden className={`mini-chart ${className}`}>
      {candles.map((c, i) => {
        const up = c.close >= c.open;
        const tone = gold ? (up ? "#ffe08a" : "#a8741a") : up ? "var(--up)" : "var(--down)";
        return (
          <g key={i} fill={tone} style={{ "--i": i } as CSSProperties}>
            <rect x={i * 10 + 4.4} y={y(c.high)} width={1.2} height={y(c.low) - y(c.high)} />
            <rect x={i * 10 + 1.6} y={y(Math.max(c.open, c.close))} width={6.8} height={Math.max(1.5, Math.abs(y(c.open) - y(c.close)))} />
          </g>
        );
      })}
    </svg>
  );
}
