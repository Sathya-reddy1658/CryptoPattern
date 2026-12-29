"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, Grid, spread, T } from "./frame";

const STEPS = 40;
/** The same day for all: a few turns, then the full move. */
const shape = Array.from({ length: STEPS + 1 }, (_, i) => {
  const t = i / STEPS;
  return t * t * (3 - 2 * t) + Math.sin(t * 19) * 0.07 * (1 - t) + Math.sin(t * 43) * 0.03 * (1 - t);
});

/** One big coin and the rest. All leave from the same point; each ends as far as its own strength takes it. */
export default function Tether({ d, beat, alt }: ArtProps<"tether">) {
  const [value, setValue] = useState(d.grip.start);
  const all = [{ name: d.big, pull: 1, show: undefined as string | undefined }, ...d.small];
  const top = Math.max(...all.map((s) => Math.abs(s.pull)));
  const span = Math.max(Math.abs(d.grip.min), Math.abs(d.grip.max));
  const [up, down] = [d.grip.max > 0, d.grip.min < 0];
  const zero = up && down ? 190 : down ? 50 : 330;
  const reach = up && down ? 160 : 290;
  const end = (pull: number) => (beat < 0 ? 0 : (-value / span) * (pull / top) * reach);
  const ys = spread(all.map((s) => zero + end(s.pull)), 21, 18, 372);
  return (
    <>
      <Frame alt={alt} tall={380}>
        <Grid y={14} w={262} h={352} rows={8} cols={7} />
        <path d={`M0 ${zero}H262`} stroke="#ece7dc" strokeOpacity={0.5} strokeWidth={1} strokeDasharray="4 6" />
        {[...all.keys()].reverse().map((i) => {
          const s = all[i];
          const main = i === 0;
          const ink = main ? "var(--gold)" : `color-mix(in oklab, var(--room-2) ${96 - i * 9}%, #55596a)`;
          return (
            <g key={s.name}>
              <path d={shape.map((v, k) => `${k ? "L" : "M"}${((k / STEPS) * 248).toFixed(1)} ${(zero + v * end(s.pull)).toFixed(1)}`).join("")} fill="none" stroke={ink} strokeWidth={main ? 3 : 1.6} strokeLinejoin="round" />
              <path d={`M248 ${zero + end(s.pull)}L272 ${ys[i]}`} stroke={ink} strokeOpacity={0.6} strokeWidth={0.9} />
              <circle cx={248} cy={zero + end(s.pull)} r={main ? 4.5 : 3} fill={ink} />
              <T x={277} y={ys[i] + 6} anchor="start" size={main ? 18 : 16} ink={main ? "var(--gold)" : "#ece7dc"}>
                {s.name}
              </T>
              <T x={400} y={ys[i] + 6} anchor="end" size={main ? 18 : 16} ink={value < 0 ? "var(--down-text)" : "var(--up)"}>
                {s.show ?? `${(value * s.pull).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`}
              </T>
            </g>
          );
        })}
      </Frame>
      <GripBar grip={d.grip} value={value} onChange={setValue} />
    </>
  );
}
