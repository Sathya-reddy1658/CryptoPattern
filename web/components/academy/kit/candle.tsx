"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { ArtProps } from "./art";
import { Frame, Grid, spread, T } from "./frame";

/** Joins turning points with small steps, the way price really gets from one to the next. */
const walk = (points: number[], span: number) =>
  points.slice(1).flatMap((to, k) => Array.from({ length: 9 }, (_, i) => (i === 8 ? to : points[k] + ((to - points[k]) * (i + 1)) / 9 + Math.sin((k * 9 + i) * 2.4) * span * 0.035)));

/** Left, what the price did. Right, the one candle that remains of it. In `build` the finger is the price. */
export default function Candle({ d, beat, alt }: ArtProps<"candle">) {
  const span = d.high - d.low;
  const [first] = useState(() => [d.open, ...walk(d.close >= d.open ? [d.open, d.low, d.high, d.close] : [d.open, d.high, d.low, d.close], span)]);
  const [path, setPath] = useState(first);
  const held = useRef(false);
  const trail = d.build ? path : first;
  const c = d.build ? { high: Math.max(...path), low: Math.min(...path), close: path.at(-1)! } : d;
  const [bottom, top] = [d.low - span * 0.14, d.high + span * 0.14];
  const y = (p: number) => 14 + ((top - p) / (top - bottom)) * 330;
  const up = c.close >= d.open;
  const ink = up ? "var(--up)" : "var(--down)";
  const show = (n: number) => d.money + Math.round(n).toLocaleString("en-US");
  const wicks = d.build || beat >= 1;
  const move = (price: number, fresh = false) => {
    const p = Math.min(top, Math.max(bottom, price));
    setPath((o) => (fresh ? [d.open, p] : [...(o.length > 90 ? o.filter((v, i) => i === 0 || i % 2 === 0 || v === Math.max(...o) || v === Math.min(...o)) : o), p]));
  };
  const priceAt = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return top - ((((e.clientY - b.top) / b.height) * 384 - 14) / 330) * (top - bottom);
  };
  const tags = [
    { name: d.words.high, price: c.high, on: wicks },
    { name: up ? d.words.close : d.words.open, price: up ? c.close : d.open, on: true },
    { name: up ? d.words.open : d.words.close, price: up ? d.open : c.close, on: true },
    { name: d.words.low, price: c.low, on: wicks },
  ];
  const ys = spread(tags.map((t) => y(t.price)), 37, 20, 332);
  const x = (i: number) => 4 + (i / Math.max(1, trail.length - 1)) * 186;
  const picture = (
    <Frame alt={alt} tall={384}>
      <Grid y={14} w={194} h={330} rows={8} cols={6} />
      <path d={trail.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join("")} fill="none" stroke="#ece7dc" strokeWidth={1.8} strokeLinejoin="round" pathLength={d.build ? undefined : 1} className={d.build ? undefined : "k-draw"} data-on={beat >= 0} />
      {tags.map((t, i) => (
        <g key={i} className="k-pin" data-on={t.on}>
          <path d={`M4 ${y(t.price)}H282`} stroke={ink} strokeOpacity={0.55} strokeWidth={1} strokeDasharray="2 5" />
          <path d={`M282 ${y(t.price)}L298 ${ys[i]}H304`} fill="none" stroke="#ece7dc" strokeOpacity={0.6} strokeWidth={1} />
          <T x={400} y={ys[i] - 2} anchor="end" size={16} ink="var(--soft)">
            {t.name}
          </T>
          <T x={400} y={ys[i] + 17} anchor="end" size={20} big>
            {show(t.price)}
          </T>
        </g>
      ))}
      <g className="k-stretch" style={{ transform: `scaleY(${wicks ? 1 : 0})`, transformOrigin: `248px ${(y(d.open) + y(c.close)) / 2}px` }}>
        <path d={`M248 ${y(c.high)}V${y(c.low)}`} stroke={ink} strokeWidth={2.4} />
      </g>
      <rect className="k-stretch" x={222} y={y(Math.max(d.open, c.close))} width={52} height={Math.max(2, Math.abs(y(d.open) - y(c.close)))} fill={ink} style={{ transform: `scaleY(${d.build || beat >= 0 ? 1 : 0})`, transformOrigin: `248px ${y(d.open)}px` }} />
      <T x={4} y={376} anchor="start" size={22} big ink={up ? "var(--up)" : "var(--down-text)"}>
        {up ? d.words.green : d.words.red}
      </T>
      {trail === first && (
        <T x={400} y={375} anchor="end" size={16} ink="var(--soft)">
          {d.words.path}
        </T>
      )}
    </Frame>
  );
  if (!d.build) return picture;
  return (
    <>
      <div
        className="k-touch"
        onPointerDown={(e) => {
          held.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(priceAt(e), true);
        }}
        onPointerMove={(e) => held.current && move(priceAt(e))}
        onPointerUp={() => (held.current = false)}
        onPointerCancel={() => (held.current = false)}
      >
        {picture}
      </div>
      <input type="range" min={Math.round(bottom)} max={Math.round(top)} value={Math.round(c.close)} aria-label={d.words.drag} aria-valuetext={show(c.close)} onChange={(e) => move(+e.target.value)} className="slider slider-big w-full" />
    </>
  );
}
