"use client";

import { nice } from "@/lib/ui/nice";
import type { Ink } from "@/lib/ui/board-types";
import type { ArtProps } from "./art";
import { at, Candle, Frame, GROUND, INK, T, TEXT } from "./frame";

const [LEFT, RIGHT, TOP, FLOOR] = [4, 352, 26, 374];

/** A real chart: price scale, grid, candles in order. Zones, lines and words arrive with the sentence that needs them. */
export default function Chart({ d, beat, alt }: ArtProps<"chart">) {
  const { candles, levels = [], zones = [], marks = [], lines = [] } = d.chart;
  const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels.map((l) => l.price), ...zones.flatMap((z) => [z.low, z.high])];
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const pad = (high - low) * 0.1 || 1;
  const slot = (RIGHT - LEFT) / candles.length;
  const x = (i: number) => LEFT + (i + 0.5) * slot;
  const y = (p: number) => TOP + ((high + pad - p) / (high - low + pad * 2)) * (FLOOR - TOP);
  const shown = beat < 0 ? 0 : at(d.upto, beat);
  const before = beat <= 0 ? 0 : at(d.upto, beat - 1);
  const on = (list: number[] | undefined, i: number) => beat >= (list?.[i] ?? 0);
  const wide = Math.min(20, slot * 0.64);
  const ticks = nice(low - pad * 0.6, high + pad * 0.6, 6);
  const heights = levels.map((l) => y(l.price));
  // Every label looks for the place near its line, zone or candle where it covers the fewest candles and no other label.
  type Box = { l: number; r: number; t: number; b: number };
  const taken: Box[] = [];
  const hit = (a: Box, o: Box) => a.l < o.r && a.r > o.l && a.t < o.b && a.b > o.t;
  const bodies = candles.map((c, i) => ({ l: x(i) - wide / 2, r: x(i) + wide / 2, t: y(c.high), b: y(c.low) }));
  const place = (text: string, lefts: number[], bases: number[], own?: number) => {
    const long = text.length * 8.4;
    const spots = bases.flatMap((base, k) =>
      lefts.map((left, n) => {
        const l = Math.max(2, Math.min(RIGHT - 2 - long, left));
        const box = { l, r: l + long, t: base - 14, b: base + 4 };
        const lines = heights.filter((h, i) => i !== own && h > box.t - 1 && h < box.b + 1).length;
        const out = box.t < 0 || box.b > 398 ? 20 : 0;
        return { x: l, y: base, box, cost: bodies.filter((o) => hit(box, o)).length + lines * 3 + taken.filter((o) => hit(box, o)).length * 14 + out + k * 0.6 + n * 0.3 };
      }),
    );
    const best = spots.reduce((a, o) => (o.cost < a.cost ? o : a));
    taken.push(best.box);
    return best;
  };
  const pins = marks.map((m) => {
    const c = candles[m.at];
    const half = m.text.length * 4.2;
    const base = m.below ? Math.min(FLOOR + 20, y(c.low) + 36) : Math.max(16, y(c.high) - 24);
    if (!m.text) return { x: x(m.at), y: base };
    return place(m.text, [x(m.at) - half, x(m.at) - half * 2 + 6, x(m.at) - 6], m.below ? [base, base + 20] : [base, base - 20]);
  });
  const names = levels.map((l, i) => place(l.label, [x(l.from ?? 0) - slot / 2 + 2, RIGHT], [heights[i] - 6, heights[i] + 18], i));
  const areas = zones.map((z) => {
    if (!z.label) return null;
    const [from, to] = [x(z.from) - slot / 2 + 4, x(z.to ?? candles.length - 1) + slot / 2 - 4 - z.label.length * 8.4];
    return place(z.label, [from, to], [y(z.high) - 7, y(z.low) + 18, y(z.high) + 18, y(z.low) - 7]);
  });
  return (
    <Frame alt={alt}>
      {ticks.map((p) => (
        <g key={p}>
          <path d={`M${LEFT} ${y(p)}H${RIGHT}`} stroke="#fff" strokeOpacity={0.08} strokeWidth={0.8} />
          <text x={400} y={y(p) + 5} fontSize={14} textAnchor="end" className="k-word k-axis" fill="#8b8f9c">
            {p >= 10000 ? `${p / 1000}k` : p.toLocaleString("en-IN")}
          </text>
        </g>
      ))}
      <path d={`M${RIGHT} ${TOP - 8}V${FLOOR + 6}`} stroke="#fff" strokeOpacity={0.16} strokeWidth={0.8} />
      {zones.map((z, i) => {
        const ink = z.tone as Ink;
        const [zx, zy, zh] = [x(z.from) - slot / 2, y(z.high), y(z.low) - y(z.high)];
        const zw = x(z.to ?? candles.length - 1) + slot / 2 - zx;
        return (
          <g key={i} className="k-grow" data-on={on(d.showAt?.zones, i)} style={{ transformOrigin: `${zx}px ${zy}px` }}>
            <rect x={zx} y={zy} width={zw} height={zh} fill={INK[ink]} opacity={0.14} />
            <path d={`M${zx} ${zy}h${zw}${zh > 3 ? `M${zx} ${zy + zh}h${zw}` : ""}`} stroke={INK[ink]} strokeOpacity={zh > 3 ? 0.75 : 1} strokeWidth={zh > 3 ? 1.1 : 1.8} />
          </g>
        );
      })}
      {candles.map((c, i) => (
        <Candle key={i} x={x(i)} w={wide} high={y(c.high)} low={y(c.low)} open={y(c.open)} close={y(c.close)} className="k-candle" on={i < shown} delay={i < shown ? Math.max(0, i - before) * 30 : 0} />
      ))}
      {levels.map((l, i) => (
        <path key={i} d={`M${x(l.from ?? 0) - slot / 2} ${heights[i]}H${RIGHT}`} stroke={INK[l.tone]} strokeWidth={1.6} pathLength={1} className="k-draw" data-on={on(d.showAt?.levels, i)} />
      ))}
      {lines.map((l, i) => (
        <path key={i} d={`M${x(l.from[0])} ${y(l.from[1])}L${x(l.to[0])} ${y(l.to[1])}`} stroke={INK[l.tone ?? "gold"]} strokeWidth={2} strokeLinecap="round" pathLength={1} className="k-draw" data-on={on(d.showAt?.lines, i)} />
      ))}
      {zones.map((z, i) => z.label && (
        <T key={i} x={areas[i]!.x} y={areas[i]!.y} anchor="start" size={16} ink={TEXT[z.tone as Ink]} on={on(d.showAt?.zones, i)} delay={400}>
          {z.label}
        </T>
      ))}
      {levels.map((l, i) => (
        <T key={i} x={names[i].x} y={names[i].y} anchor="start" size={16} ink={TEXT[l.tone]} on={on(d.showAt?.levels, i)} delay={300}>
          {l.label}
        </T>
      ))}
      {marks.map((m, i) => {
        const [px, py] = [x(m.at), m.below ? y(candles[m.at].low) + 3 : y(candles[m.at].high) - 3];
        return (
          <g key={i} className="k-pin" data-on={on(d.showAt?.marks, i)}>
            {m.text && <path d={`M${px} ${py}V${pins[i].y + (m.below ? -14 : 5)}`} stroke="#ece7dc" strokeWidth={1} />}
            <circle cx={px} cy={py} r={2.4} fill={GROUND} stroke="#ece7dc" strokeWidth={1.2} />
            {m.text && (
              <T x={pins[i].x} y={pins[i].y} anchor="start" size={16}>
                {m.text}
              </T>
            )}
          </g>
        );
      })}
    </Frame>
  );
}
