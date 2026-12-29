"use client";

import { useMemo, useRef } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { useProgress } from "./use-progress";

export type Tone = "up" | "down" | "gold" | "room" | "plain";
export interface ChartLevel {
  price: number;
  label: string;
  tone: Tone;
  /** Candle where the line starts. */
  from?: number;
}
export interface ChartProps {
  candles: Ohlc[];
  levels?: ChartLevel[];
  zones?: { low: number; high: number; from: number; to?: number; label?: string; tone: Tone }[];
  marks?: { at: number; text: string; below?: boolean }[];
  lines?: { from: [number, number]; to: [number, number]; tone?: Tone }[];
  /** Words for people who cannot see the chart. */
  alt: string;
  replay?: string;
  tag?: string;
  /** Height for a chart 800 wide. */
  height?: number;
  className?: string;
}

const color: Record<Tone, string> = { up: "var(--up)", down: "var(--down)", gold: "var(--gold)", room: "var(--room-2)", plain: "var(--fg)" };
const W = 800;
const RIGHT = 104;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Candles that form one after another as you scroll. The server sends the finished drawing, so it also works without scripts. */
export function LiveChart({ candles, levels = [], zones = [], marks = [], lines = [], alt, replay, tag, height = 420, className = "" }: ChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const plan = useMemo(() => {
    const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels.map((l) => l.price), ...zones.flatMap((z) => [z.low, z.high])];
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    const pad = (high - low) * 0.12 || 1;
    const slot = (W - RIGHT) / candles.length;
    return { slot, x: (i: number) => (i + 0.5) * slot, y: (p: number) => ((high + pad - p) / (high - low + pad * 2)) * height };
  }, [candles, levels, zones, height]);
  const { slot, x, y } = plan;

  const paint = (t: number) => {
    const root = box.current;
    if (!root) return;
    const head = t * (candles.length + 3);
    root.querySelectorAll<SVGGElement>("[data-c]").forEach((g) => {
      const grown = clamp(head - Number(g.dataset.c));
      g.style.transform = `scaleY(${(1 - (1 - grown) ** 3).toFixed(3)})`;
      g.style.opacity = grown > 0 ? "1" : "0";
    });
    root.querySelectorAll<SVGElement>("[data-at]").forEach((g) => {
      const seen = clamp((head - Number(g.dataset.at)) / 2.5);
      g.style.opacity = seen.toFixed(3);
      if (g.dataset.wipe) g.style.clipPath = `inset(-20px ${((1 - seen) * 100).toFixed(1)}% -20px 0)`;
    });
  };
  const again = useProgress(box, paint);

  // Labels on the right may sit close together, so push them apart.
  const spots = levels.map((l, i) => ({ i, at: y(l.price) })).sort((a, b) => a.at - b.at);
  for (let k = 1; k < spots.length; k++) spots[k].at = Math.max(spots[k].at, spots[k - 1].at + 27);
  const labelY = new Map(spots.map((s) => [s.i, s.at]));

  return (
    <div ref={box} className={`relative ${className}`}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={alt} className="num block w-full overflow-visible">
        {[0.2, 0.4, 0.6, 0.8].map((g) => (
          <path key={g} d={`M0 ${height * g}H${W - RIGHT}`} stroke="var(--rule)" />
        ))}
        {zones.map((z, i) => (
          <g key={i} data-at={z.from} data-wipe>
            <rect x={z.from * slot} y={y(z.high)} width={((z.to ?? candles.length) - z.from) * slot} height={y(z.low) - y(z.high)} fill={color[z.tone]} opacity={0.17} />
            {z.label && (
              <text x={z.from * slot + 8} y={y(z.high) - 8} fill={color[z.tone]} fontSize={19} fontWeight={650}>
                {z.label}
              </text>
            )}
          </g>
        ))}
        {candles.map((c, i) => {
          const up = c.close >= c.open;
          const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
          return (
            <g key={i} data-c={i} style={{ transformOrigin: `${x(i)}px ${y(c.open)}px` }} fill={up ? "var(--up)" : "var(--down)"}>
              <rect x={x(i) - 1.25} y={y(c.high)} width={2.5} height={Math.max(1, y(c.low) - y(c.high))} opacity={0.8} />
              <rect x={x(i) - slot * 0.33} y={top} width={slot * 0.66} height={Math.max(2.5, bottom - top)} rx={Math.min(2, slot * 0.1)} />
            </g>
          );
        })}
        {lines.map((l, i) => (
          <g key={i} data-at={Math.max(l.from[0], l.to[0]) - 2} data-wipe>
            <path d={`M${x(l.from[0])} ${y(l.from[1])}L${x(l.to[0])} ${y(l.to[1])}`} stroke={color[l.tone ?? "gold"]} strokeWidth={3} strokeLinecap="round" />
          </g>
        ))}
        {levels.map((l, i) => {
          const start = l.from ?? 0;
          return (
            <g key={i} data-at={start} data-wipe>
              <path d={`M${start * slot} ${y(l.price)}H${W - RIGHT}`} stroke={color[l.tone]} strokeWidth={2} strokeDasharray={l.tone === "plain" ? "4 6" : undefined} />
              <text x={W - RIGHT + 10} y={(labelY.get(i) ?? 0) + 6} fill={color[l.tone]} fontSize={18} fontWeight={650}>
                {l.label}
              </text>
            </g>
          );
        })}
        {marks.map((m, i) => {
          const c = candles[Math.min(m.at, candles.length - 1)];
          const at = m.below ? y(c.low) + 28 : y(c.high) - 16;
          const cx = Math.min(W - RIGHT - 40, Math.max(44, x(m.at)));
          return (
            <text key={i} data-at={m.at} x={cx} y={at} textAnchor="middle" fill="var(--fg)" stroke="var(--night)" strokeWidth={6} paintOrder="stroke" fontSize={19} fontWeight={650}>
              {m.text}
            </text>
          );
        })}
      </svg>
      <div className="mt-2 flex min-h-11 items-center justify-between gap-4">
        {tag ? <span className="tag tag-example">{tag}</span> : <span />}
        {replay && (
          <button type="button" className="link min-h-11 text-base" onClick={again}>
            {replay}
          </button>
        )}
      </div>
    </div>
  );
}
