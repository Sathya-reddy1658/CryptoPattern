"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { ArtProps } from "./art";
import { Frame, T } from "./solid";

/** One huge candle. Beat by beat it names its four prices; in `build` the finger is the market. */
export default function Candle({ d, beat, alt }: ArtProps<"candle">) {
  const [now, setNow] = useState({ high: d.high, low: d.low, close: d.close });
  const held = useRef(false);
  const span = d.high - d.low;
  const [bottom, top] = [d.low - span * 0.12, d.high + span * 0.12];
  const y = (p: number) => 24 + ((top - p) / (top - bottom)) * 340;
  const c = d.build ? now : { high: d.high, low: d.low, close: d.close };
  const up = c.close >= d.open;
  const ink = up ? "var(--up)" : "var(--down)";
  const [t, h] = [y(Math.max(d.open, c.close)), Math.max(3, Math.abs(y(d.open) - y(c.close)))];
  const show = (n: number) => d.money + Math.round(n).toLocaleString("en-US");
  const body = d.build ? 1 : beat >= 0 ? 1 : 0;
  const wicks = d.build || beat >= 1;
  const move = (price: number, fresh = false) => {
    const p = Math.min(top, Math.max(bottom, price));
    setNow((o) => (fresh ? { high: Math.max(d.open, p), low: Math.min(d.open, p), close: p } : { high: Math.max(o.high, p), low: Math.min(o.low, p), close: p }));
  };
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return top - (((e.clientY - b.top) / b.height) * 400 - 24) / 340 * (top - bottom);
  };
  const tag = (name: string, price: number, side: 1 | -1, on: boolean, delay = 0) => (
    <g className="k-pin" data-on={on} style={{ transitionDelay: `${delay}ms` }}>
      <path d={`M${side > 0 ? 262 : 148} ${y(price)}H${side > 0 ? 292 : 112}`} stroke="#f6f1e8" strokeWidth={2.5} />
      <T x={side > 0 ? 298 : 106} y={y(price) - 1} anchor={side > 0 ? "start" : "end"} size={18} ink="var(--room-2)">
        {name}
      </T>
      <T x={side > 0 ? 298 : 106} y={y(price) + 22} anchor={side > 0 ? "start" : "end"} size={22} big>
        {show(price)}
      </T>
    </g>
  );
  const picture = (
    <Frame alt={alt}>
      <g className="k-stretch" style={{ transform: `scaleY(${wicks ? 1 : 0})`, transformOrigin: `200px ${t + h / 2}px` }}>
        <path d={`M200 ${y(c.high)}V${y(c.low)}`} stroke={ink} strokeWidth={13} />
        <path d={`M209 ${y(c.high) - 4}V${y(c.low) - 4}`} stroke={`color-mix(in oklab, ${ink} 45%, #000)`} strokeWidth={6} />
      </g>
      <g className="k-stretch" style={{ transform: `scaleY(${body})`, transformOrigin: `200px ${y(d.open)}px` }}>
        <path d={`M248 ${t}l26 -15v${h}l-26 15z`} fill={`color-mix(in oklab, ${ink} 45%, #000)`} />
        <rect x={150} y={t} width={98} height={h} fill={ink} />
        <path d={`M150 ${t}l26 -15h98l-26 15z`} fill={`color-mix(in oklab, ${ink} 62%, #fff)`} />
      </g>
      {tag(d.words.open, d.open, -1, true)}
      {tag(d.words.close, c.close, 1, body > 0, 300)}
      {!d.build && tag(d.words.high, c.high, -1, beat >= 1, 250)}
      {!d.build && tag(d.words.low, c.low, 1, beat >= 1, 350)}
      <T x={200} y={394} size={24} big ink={up ? "var(--up)" : "var(--down-text)"}>
        {up ? d.words.green : d.words.red}
      </T>
    </Frame>
  );
  if (!d.build) return picture;
  return (
    <div
      className="k-touch"
      onPointerDown={(e) => {
        held.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(at(e), true);
      }}
      onPointerMove={(e) => held.current && move(at(e))}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      {picture}
      <input type="range" min={Math.round(bottom)} max={Math.round(top)} value={Math.round(c.close)} aria-label={d.words.drag} aria-valuetext={show(c.close)} onChange={(e) => move(+e.target.value)} className="slider slider-big w-full" />
    </div>
  );
}
