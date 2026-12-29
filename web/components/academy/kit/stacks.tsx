"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { at, Frame, INK, T, TEXT } from "./frame";

const money = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

/** Amounts to compare: the number large, its measure under it. What is gone stays as a thin dotted line. */
export default function Stacks({ d, beat, alt }: ArtProps<"stacks">) {
  const [grip, setGrip] = useState(d.grip?.start ?? 0);
  const n = d.stacks.length;
  const high = Math.min(168, 400 / n);
  const size = Math.min(80, high * 0.48);
  return (
    <>
      <Frame alt={alt} tall={high * n}>
        {d.stacks.map((s, k) => {
          const value = d.sum === "fall" ? s.at[0] * (1 - grip / 100) : at(s.at, beat);
          const most = Math.max(...s.at.map(Math.abs), Math.abs(value));
          const line = high * (k + 1) - 22;
          const wide = (v: number) => (v === 0 ? 0 : Math.max(0.006, Math.min(1, Math.abs(v) / d.top))) * 400;
          return (
            <g key={s.name}>
              <T x={0} y={line - size * 0.8 - 30} anchor="start" size={18}>
                {s.name}
              </T>
              {s.note && (
                <T x={400} y={line - 16} anchor="end" size={16} ink="var(--soft)">
                  {at(s.note, beat)}
                </T>
              )}
              <text key={Math.round(value)} x={-2} y={line - 19} fontSize={size} className={`k-huge ${d.grip ? "" : "k-pop"}`} fill={TEXT[s.ink]}>
                {money(value)}
              </text>
              <path d={`M0 ${line}H400`} stroke="#fff" strokeOpacity={0.12} />
              <path d={`M0 ${line}H${wide(most)}`} stroke={INK[s.ink]} strokeOpacity={0.6} strokeWidth={1.6} strokeDasharray="2 5" />
              <rect y={line - 2.5} width={400} height={5} fill={INK[s.ink]} className="k-glide" style={{ transform: `scaleX(${wide(value) / 400})` }} />
              {Array.from({ length: 11 }, (_, i) => (
                <path key={i} d={`M${Math.min(399.5, i * 40 + 0.5)} ${line + 5}v${i % 5 ? 4 : 8}`} stroke="#fff" strokeOpacity={0.3} strokeWidth={0.9} />
              ))}
            </g>
          );
        })}
      </Frame>
      {d.grip && <GripBar grip={d.grip} value={grip} onChange={setGrip} />}
    </>
  );
}
