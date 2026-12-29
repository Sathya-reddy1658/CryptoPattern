"use client";

import type { ArtProps } from "./art";
import { Frame, GROUND, HAIR, INK, T, TEXT } from "./frame";

/** A timeline read from top to bottom. The line fills as you go, and can end in several ways. */
export default function Road({ d, beat, alt }: ArtProps<"road">) {
  const n = d.stops.length;
  const fork = d.ends?.length ?? 0;
  const row = Math.min(76, (fork ? 268 : 380) / n);
  const y = (i: number) => 24 + i * row;
  const last = y(n - 1);
  const here = Math.min(n - 1, beat);
  const open = beat >= n - 1;
  const wide = 400 / Math.max(1, fork);
  const base = last + 74;
  return (
    <Frame alt={alt} tall={fork ? base + 70 : last + 34}>
      <path d={`M14 ${y(0)}V${last}`} stroke={HAIR} strokeWidth={1.4} />
      <path d={`M14 ${y(0)}V${last}`} stroke="var(--gold)" strokeWidth={2} className="k-stretch" style={{ transform: `scaleY(${n > 1 ? Math.max(0, here) / (n - 1) : 1})`, transformOrigin: `14px ${y(0)}px` }} />
      {d.ends?.map((e, i) => {
        const x = wide * i;
        return (
          <g key={i} className="k-pin" data-on={open} style={{ transitionDelay: `${250 + i * 120}ms` }}>
            <path d={`M14 ${last}V${last + 42}H${x + 14}V${base}`} fill="none" stroke={INK[e.ink]} strokeOpacity={0.7} strokeWidth={1.3} />
            <path d={`M${x + 2} ${base}H${x + wide - 10}`} stroke={INK[e.ink]} strokeWidth={2} />
            <text x={x + 2} y={base + 34} fontSize={e.value.length > 6 || fork > 3 ? 23 : 31} className="k-huge" fill={TEXT[e.ink]}>
              {e.value}
            </text>
            <T x={x + 2} y={base + 58} anchor="start" size={16} ink="var(--soft)">
              {e.name}
            </T>
          </g>
        );
      })}
      {d.stops.map((s, i) => {
        const on = beat >= i;
        const ink = i === here ? "var(--gold)" : INK[s.ink ?? "plain"];
        return (
          <g key={s.name}>
            <circle cx={14} cy={y(i)} r={i === here ? 8 : 6} fill={on ? ink : GROUND} stroke={on ? ink : "#6d7180"} strokeWidth={1.6} className="k-paint" />
            <T x={40} y={y(i) + (s.say ? 2 : 8)} anchor="start" size={23} big ink={on ? TEXT[s.ink ?? "plain"] : "#8b8f9c"}>
              {s.name}
            </T>
            {s.say && (
              <T x={40} y={y(i) + 23} anchor="start" size={16} ink="var(--soft)">
                {s.say}
              </T>
            )}
          </g>
        );
      })}
    </Frame>
  );
}
