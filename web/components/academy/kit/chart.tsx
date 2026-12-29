"use client";

import type { Ink } from "@/lib/ui/board-types";
import type { ArtProps } from "./art";
import { at, Frame, INK, TEXT } from "./solid";

const [LEFT, RIGHT, TOP, FLOOR] = [6, 394, 30, 372];

/** Solid candles that land one after another. Zones, lines and words arrive with the sentence that needs them. */
export default function Chart({ d, beat, alt }: ArtProps<"chart">) {
  const { candles, levels = [], zones = [], marks = [], lines = [] } = d.chart;
  const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels.map((l) => l.price), ...zones.flatMap((z) => [z.low, z.high])];
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const pad = (high - low) * 0.09 || 1;
  const slot = (RIGHT - LEFT) / candles.length;
  const x = (i: number) => LEFT + (i + 0.5) * slot;
  const y = (p: number) => TOP + ((high + pad - p) / (high - low + pad * 2)) * (FLOOR - TOP);
  const shown = beat < 0 ? 0 : at(d.upto, beat);
  const before = beat <= 0 ? 0 : at(d.upto, beat - 1);
  const on = (list: number[] | undefined, i: number) => beat >= (list?.[i] ?? 0);
  const wide = slot * 0.6;
  const deep = Math.min(9, wide * 0.5);
  return (
    <Frame alt={alt}>
      {zones.map((z, i) => {
        const ink = z.tone as Ink;
        const [zx, zy, zh] = [x(z.from) - slot / 2, y(z.high), Math.max(6, y(z.low) - y(z.high))];
        const zw = x(z.to ?? candles.length - 1) + slot / 2 - zx;
        return (
          <g key={i} className="k-grow" data-on={on(d.showAt?.zones, i)} style={{ transformOrigin: `${zx}px ${zy}px` }}>
            <rect x={zx} y={zy} width={zw} height={zh} fill={INK[ink]} opacity={0.3} />
            <path d={`M${zx} ${zy}h${zw}M${zx} ${zy + zh}h${zw}`} stroke={INK[ink]} strokeWidth={2} />
            {z.label && (
              <text x={zx + 8} y={zy - 8 < 20 ? zy + zh + 20 : zy - 8} fontSize={18} className="k-word" fill={TEXT[ink]}>
                {z.label}
              </text>
            )}
          </g>
        );
      })}
      {levels.map((l, i) => (
        <path key={i} d={`M${x(l.from ?? 0) - slot / 2} ${y(l.price)}H${RIGHT}`} stroke={INK[l.tone]} strokeWidth={3} pathLength={1} className="k-draw" data-on={on(d.showAt?.levels, i)} />
      ))}
      {candles.map((c, i) => {
        const up = c.close >= c.open;
        const ink = up ? "var(--up)" : "var(--down)";
        const [t, h] = [y(Math.max(c.open, c.close)), Math.max(2.5, Math.abs(y(c.open) - y(c.close)))];
        const l = x(i) - wide / 2;
        return (
          <g key={i} className="k-candle" data-on={i < shown} style={{ transitionDelay: i < shown ? `${Math.max(0, i - before) * 34}ms` : "0ms", transformOrigin: `${x(i)}px ${y(c.open)}px` }}>
            <rect x={x(i) - 1.3} y={y(c.high)} width={2.6} height={y(c.low) - y(c.high)} fill={ink} />
            <path d={`M${l + wide} ${t}l${deep} ${-deep * 0.55}v${h}l${-deep} ${deep * 0.55}z`} fill={`color-mix(in oklab, ${ink} 45%, #000)`} />
            <rect x={l} y={t} width={wide} height={h} fill={ink} />
            <path d={`M${l} ${t}l${deep} ${-deep * 0.55}h${wide}l${-deep} ${deep * 0.55}z`} fill={`color-mix(in oklab, ${ink} 62%, #fff)`} />
          </g>
        );
      })}
      {lines.map((l, i) => (
        <path key={i} d={`M${x(l.from[0])} ${y(l.from[1])}L${x(l.to[0])} ${y(l.to[1])}`} stroke={INK[l.tone ?? "gold"]} strokeWidth={4} strokeLinecap="round" pathLength={1} className="k-draw" data-on={on(d.showAt?.lines, i)} />
      ))}
      {levels.map((l, i) => {
        const w = l.label.length * 9.4 + 16;
        return (
          <g key={i} className="k-pin" data-on={on(d.showAt?.levels, i)}>
            <rect x={LEFT} y={y(l.price) - 13} width={w} height={26} fill={l.tone === "plain" ? "#f6f1e8" : INK[l.tone]} />
            <text x={LEFT + 8} y={y(l.price) + 6} fontSize={17} className="k-word" fill={l.tone === "room" ? "#fff" : "#17100a"}>
              {l.label}
            </text>
          </g>
        );
      })}
      {marks.map((m, i) => {
        const c = candles[m.at];
        const my = m.below ? Math.min(FLOOR + 18, y(c.low) + 34) : Math.max(20, y(c.high) - 24);
        const w = m.text.length * 9 + 16;
        const mx = Math.min(RIGHT - w / 2, Math.max(LEFT + w / 2, x(m.at)));
        return (
          <g key={i} className="k-pin" data-on={on(d.showAt?.marks, i)}>
            <path d={`M${x(m.at)} ${m.below ? y(c.low) + 4 : y(c.high) - 4}V${my + (m.below ? -18 : 6)}`} stroke="#f6f1e8" strokeWidth={2} />
            <rect x={mx - w / 2} y={my - 18} width={w} height={25} fill="#f6f1e8" />
            <text x={mx} y={my} fontSize={17} textAnchor="middle" className="k-word" fill="#17100a">
              {m.text}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}
