"use client";

import type { ArtProps } from "./art";
import { Frame, INK, T, TEXT } from "./solid";

/** A road that bends down the screen. You are the green candle; every beat walks you to the next stop. */
export default function Road({ d, beat, alt }: ArtProps<"road">) {
  const n = d.stops.length;
  const fork = d.ends?.length ?? 0;
  const bottom = fork ? 236 : 366;
  const spots = d.stops.map((_, i) => ({ x: i % 2 ? 292 : 108, y: n === 1 ? 60 : 44 + (i * (bottom - 44)) / (n - 1) }));
  const path = spots.map((p, i) => (i ? `C${spots[i - 1].x} ${(spots[i - 1].y + p.y) / 2 + 12} ${p.x} ${(spots[i - 1].y + p.y) / 2 - 12} ${p.x} ${p.y}` : `M${p.x} ${p.y}`)).join("");
  const here = Math.min(n - 1, Math.max(0, beat));
  const last = spots[n - 1];
  const open = beat >= n - 1 || beat >= 9;
  const wide = 400 / Math.max(1, fork);
  return (
    <Frame alt={alt}>
      <path d={path} transform="translate(0 9)" stroke="#000" strokeOpacity={0.4} strokeWidth={40} fill="none" strokeLinecap="round" />
      <path d={path} stroke="color-mix(in oklab, var(--room) 45%, #1b1c26)" strokeWidth={40} fill="none" strokeLinecap="round" />
      <path d={path} stroke="#fff" strokeOpacity={0.55} strokeWidth={3} strokeDasharray="9 12" fill="none" />
      {d.ends?.map((e, i) => {
        const x = wide * (i + 0.5);
        const long = e.value.length > 6 || fork > 4;
        return (
          <g key={e.name} className="k-pin" data-on={open} style={{ transitionDelay: `${300 + i * 130}ms` }}>
            <path d={`M${last.x} ${last.y}C${last.x} 290 ${x} 280 ${x} 318`} stroke={INK[e.ink]} strokeWidth={9} fill="none" strokeLinecap="round" />
            <rect x={x - wide / 2 + 3} y={318} width={wide - 6} height={76} fill={INK[e.ink]} />
            <text x={x} y={348} fontSize={long ? 21 : 27} textAnchor="middle" className="k-big" fill="#17100a">
              {e.value}
            </text>
            <text x={x} y={378} fontSize={16} textAnchor="middle" className="k-word" fill="#17100a">
              {e.name}
            </text>
          </g>
        );
      })}
      {d.stops.map((s, i) => {
        const p = spots[i];
        const right = p.x < 200;
        const on = beat >= i || beat < 0;
        return (
          <g key={s.name}>
            <circle cx={p.x} cy={p.y} r={17} fill={on ? INK[s.ink ?? "gold"] : "#4a4c59"} className="k-paint" />
            <text x={p.x} y={p.y + 7} fontSize={20} textAnchor="middle" className="k-big" fill="#17100a">
              {i + 1}
            </text>
            <T x={p.x + (right ? 34 : -34)} y={p.y - (s.say ? 3 : -6)} anchor={right ? "start" : "end"} size={21} big ink={on ? TEXT[s.ink ?? "plain"] : "#8f919d"}>
              {s.name}
            </T>
            {s.say && (
              <T x={p.x + (right ? 34 : -34)} y={p.y + 18} anchor={right ? "start" : "end"} size={16} ink="var(--soft)">
                {s.say}
              </T>
            )}
          </g>
        );
      })}
      <g className="k-glide" style={{ transform: `translate(${spots[here].x}px, ${spots[here].y - 22}px)` }}>
        <rect x={-1.5} y={-44} width={3} height={48} fill="var(--up)" />
        <rect x={-9} y={-36} width={18} height={30} fill="var(--up)" />
        <path d="M9 -36l7 -4v30l-7 4z" fill="color-mix(in oklab, var(--up) 45%, #000)" />
        <path d="M-9 -36l7 -4h18l-7 4z" fill="color-mix(in oklab, var(--up) 60%, #fff)" />
      </g>
    </Frame>
  );
}
