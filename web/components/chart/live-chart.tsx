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
export interface ChartData {
  candles: Ohlc[];
  levels?: ChartLevel[];
  zones?: { low: number; high: number; from: number; to?: number; label?: string; tone: Tone }[];
  marks?: { at: number; text: string; below?: boolean }[];
  lines?: { from: [number, number]; to: [number, number]; tone?: Tone }[];
  /** Words for people who cannot see the chart. */
  alt: string;
  /** Shown on the chart: "Example", or where real prices come from. */
  tag?: string;
}
interface Props extends ChartData {
  replay?: string;
  /** Plays by itself when first seen, instead of following the scroll. */
  once?: boolean;
  /** Tailwind height classes. */
  size?: string;
  className?: string;
}

const ink: Record<Tone, string> = { up: "var(--up)", down: "var(--down-text)", gold: "var(--gold)", room: "var(--room-2)", plain: "var(--fg)" };
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Candles that form one after another as you scroll. Candles still to come are always faintly there,
 * so the picture can be read at any scroll speed. The server sends it finished, so it also works without scripts.
 * Shapes stretch with the box; words are real text on top, so they stay readable on a phone.
 */
export function LiveChart({ candles, levels = [], zones = [], marks = [], lines = [], alt, replay, once = false, tag, size = "h-64 md:h-88", className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const { x, y, slot } = useMemo(() => {
    const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels.map((l) => l.price), ...zones.flatMap((z) => [z.low, z.high])];
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    const pad = (high - low) * 0.13 || 1;
    const width = 100 / candles.length;
    return { slot: width, x: (i: number) => (i + 0.5) * width, y: (p: number) => ((high + pad - p) / (high - low + pad * 2)) * 100 };
  }, [candles, levels, zones]);

  const again = useProgress(box, (t) => {
    const root = box.current;
    if (!root) return;
    const head = t * (candles.length + 3);
    root.querySelectorAll<SVGGElement>("[data-c]").forEach((g) => {
      const grown = clamp(head - Number(g.dataset.c));
      g.style.transform = grown > 0 ? `scaleY(${(1 - (1 - grown) ** 3).toFixed(3)})` : "none";
      g.style.opacity = grown > 0 ? "1" : "0.16";
    });
    root.querySelectorAll<HTMLElement | SVGElement>("[data-at]").forEach((g) => {
      const seen = clamp((head - Number(g.dataset.at)) / 2.5);
      g.style.opacity = (0.28 + 0.72 * seen).toFixed(3);
    });
  }, { once });

  // Labels on the right may sit close together, so push them apart.
  const spots = levels.map((l, i) => ({ i, at: y(l.price) })).sort((a, b) => a.at - b.at);
  for (let k = 1; k < spots.length; k++) spots[k].at = Math.max(spots[k].at, spots[k - 1].at + 10);
  const labelY = new Map(spots.map((s) => [s.i, s.at]));

  return (
    <figure ref={box} className={className}>
      <div role="img" aria-label={alt} className={`grid ${levels.length ? "grid-cols-[1fr_auto]" : ""} ${size}`}>
        <div className="relative">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            {[20, 40, 60, 80].map((g) => (
              <path key={g} d={`M0 ${g}H100`} stroke="var(--rule)" vectorEffect="non-scaling-stroke" />
            ))}
            {zones.map((z, i) => (
              <rect key={i} data-at={z.from} x={z.from * slot} y={y(z.high)} width={((z.to ?? candles.length) - z.from) * slot} height={y(z.low) - y(z.high)} fill={ink[z.tone]} fillOpacity={0.2} />
            ))}
            {candles.map((c, i) => {
              const up = c.close >= c.open;
              const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
              return (
                <g key={i} data-c={i} style={{ transformOrigin: `${x(i)}px ${y(c.open)}px` }} fill={up ? "var(--up)" : "var(--down)"}>
                  <path d={`M${x(i)} ${y(c.high)}V${y(c.low)}`} stroke={up ? "var(--up)" : "var(--down)"} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                  <rect x={x(i) - slot * 0.34} y={top} width={slot * 0.68} height={Math.max(0.6, bottom - top)} />
                </g>
              );
            })}
            {lines.map((l, i) => (
              <path key={i} data-at={Math.max(l.from[0], l.to[0]) - 2} d={`M${x(l.from[0])} ${y(l.from[1])}L${x(l.to[0])} ${y(l.to[1])}`} stroke={ink[l.tone ?? "gold"]} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
            ))}
            {levels.map((l, i) => (
              <path key={i} data-at={l.from ?? 0} d={`M${(l.from ?? 0) * slot} ${y(l.price)}H100`} stroke={ink[l.tone]} strokeWidth={2} strokeDasharray={l.tone === "plain" ? "4 6" : undefined} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {zones.map(
            (z, i) =>
              z.label && (
                <span key={i} data-at={z.from} className="chart-word" style={{ left: `${z.from * slot}%`, top: `${y(z.high)}%`, translate: "0 -100%", color: ink[z.tone] }}>
                  {z.label}
                </span>
              ),
          )}
          {marks.map((m, i) => {
            const c = candles[Math.min(m.at, candles.length - 1)];
            const at = x(m.at);
            return (
              <span
                key={i}
                data-at={m.at}
                className="chart-word"
                style={{ left: `${at}%`, top: `${m.below ? y(c.low) : y(c.high)}%`, translate: `${at < 16 ? "-8%" : at > 84 ? "-92%" : "-50%"} ${m.below ? "15%" : "-115%"}` }}
              >
                {m.text}
              </span>
            );
          })}
        </div>
        {levels.length > 0 && (
          <div className="num relative grid pl-2 text-sm font-semibold md:text-base">
            {levels.map((l, i) => (
              // Every label also sits in the flow, unseen, so the widest one sets the column.
              <span key={i} className="invisible col-start-1 row-start-1 whitespace-nowrap">
                {l.label}
              </span>
            ))}
            {levels.map((l, i) => (
              <span key={`${i}t`} data-at={l.from ?? 0} className="absolute left-2 -translate-y-1/2 whitespace-nowrap" style={{ top: `${labelY.get(i)}%`, color: ink[l.tone] }}>
                {l.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {(tag || replay) && (
        <figcaption className="mt-2 flex min-h-11 items-center justify-between gap-4">
          {tag ? <span className="tag tag-example whitespace-normal">{tag}</span> : <span />}
          {replay && (
            <button type="button" className="link min-h-11 shrink-0 text-base" onClick={again}>
              {replay}
            </button>
          )}
        </figcaption>
      )}
    </figure>
  );
}
