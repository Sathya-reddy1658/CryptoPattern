"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { at, Frame, INK, T, TEXT } from "./solid";

const SLABS = 22;
const money = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

/** Piles of notes. What is gone stays as an outline, so the loss can be seen. */
export default function Stacks({ d, beat, alt }: ArtProps<"stacks">) {
  const [grip, setGrip] = useState(d.grip?.start ?? 0);
  const width = 400 / d.stacks.length;
  const wide = Math.min(150, width - 46);
  const deep = wide * 0.3;
  const floor = 340;
  const thick = 11.4;
  return (
    <>
      <Frame alt={alt}>
        {d.stacks.map((s, k) => {
          const start = Math.abs(s.at[0]);
          const value = d.sum === "fall" ? s.at[0] * (1 - grip / 100) : at(s.at, beat);
          const slabs = Math.max(value === 0 ? 0 : 1, Math.round((Math.abs(value) / d.top) * SLABS));
          const most = Math.max(slabs, Math.round((Math.max(start, ...s.at.map(Math.abs)) / d.top) * SLABS));
          const x = k * width + (width - wide - deep) / 2;
          const topY = floor - most * thick - deep * 0.5;
          const mid = x + (wide + deep) / 2;
          return (
            <g key={s.name}>
              <path d={`M${x} ${floor}V${topY + deep * 0.5}l${deep} ${-deep * 0.5}h${wide}V${floor - deep * 0.5}`} fill="none" stroke={TEXT[s.ink]} strokeOpacity={0.45} strokeDasharray="4 6" />
              {Array.from({ length: most }, (_, i) => (
                <g key={i} className="k-note" data-on={i < slabs} data-side={i % 2 ? "l" : "r"} style={{ transitionDelay: `${i < slabs ? i * 16 : (most - i) * 16}ms` }}>
                  <g transform={`translate(${x} ${floor - i * thick})`}>
                    <path d={`M${wide} 0l${deep} ${-deep * 0.5}v${-thick + 2}l${-deep} ${deep * 0.5}z`} fill={`color-mix(in oklab, ${INK[s.ink]} 45%, #000)`} />
                    <rect y={-thick + 2} width={wide} height={thick - 2} fill={INK[s.ink]} />
                    <path d={`M0 ${-thick + 2}l${deep} ${-deep * 0.5}h${wide}l${-deep} ${deep * 0.5}z`} fill={`color-mix(in oklab, ${INK[s.ink]} 65%, #fff)`} />
                  </g>
                </g>
              ))}
              <text key={Math.round(value)} x={mid} y={Math.max(46, topY - 16)} fontSize={d.stacks.length > 2 ? 36 : 58} textAnchor="middle" className={`k-huge ${d.grip ? "" : "k-pop"}`} fill={TEXT[s.ink]}>
                {money(value)}
              </text>
              <T x={mid} y={floor + 28} size={20}>
                {s.name}
              </T>
              {s.note && (
                <T x={mid} y={floor + 52} size={17} ink="var(--soft)">
                  {at(s.note, beat)}
                </T>
              )}
            </g>
          );
        })}
      </Frame>
      {d.grip && <GripBar grip={d.grip} value={grip} onChange={setGrip} />}
    </>
  );
}
