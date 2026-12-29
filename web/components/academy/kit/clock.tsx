"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, HAIR, INK, T } from "./frame";

const INNER = 92;
const say = (h: number) => `${Math.floor(h) % 12 || 12}${h % 1 ? `:${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : ""} ${h % 24 < 12 ? "am" : "pm"}`;
const point = (h: number, r: number) => {
  const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
  return `${(200 + Math.cos(a) * r).toFixed(1)} ${(196 + Math.sin(a) * r).toFixed(1)}`;
};
const slice = (from: number, to: number, r: number) => {
  const long = (to - from + 24) % 24 || 24;
  return `M${point(from, INNER)}L${point(from, r)}A${r} ${r} 0 ${long > 12 ? 1 : 0} 1 ${point(from + long, r)}L${point(from + long, INNER)}A${INNER} ${INNER} 0 ${long > 12 ? 1 : 0} 0 ${point(from, INNER)}Z`;
};

/** One day in India as a dial. The hand is yours. */
export default function Clock({ d, beat, alt }: ArtProps<"clock">) {
  const [hour, setHour] = useState(18);
  const most = Math.max(...(d.slices ?? []).map((s) => s.share ?? 1), 0.0001);
  const inside = d.slices?.find((s) => (hour - s.from + 24) % 24 < ((s.to - s.from + 24) % 24 || 24));
  const near = d.marks?.find((m) => Math.abs(m.at - hour) < 0.26);
  return (
    <>
      <Frame alt={alt} tall={426}>
        <circle cx={200} cy={196} r={156} fill="#0b0d14" stroke={HAIR} />
        <path d={Array.from({ length: 96 }, (_, i) => `M${point(i / 4, i % 4 ? 151 : 146)}L${point(i / 4, 156)}`).join("")} stroke="#fff" strokeOpacity={0.4} strokeWidth={0.9} />
        {d.slices?.map((s, i) => (
          <path key={i} d={slice(s.from, s.to, beat < 0 ? INNER + 3 : INNER + 6 + 42 * ((s.share ?? 1) / most) ** 1.6)} fill={s === inside ? "var(--gold)" : INK[s.ink ?? "room"]} fillOpacity={s === inside ? 0.9 : 0.34} stroke="#0b0d14" strokeWidth={2} className="k-slice" style={{ transitionDelay: `${i * 60}ms` }} />
        ))}
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = point(h, 178).split(" ").map(Number);
          return (
            <T key={h} x={x} y={y + 6} size={17}>
              {say(h).replace(" ", "")}
            </T>
          );
        })}
        {d.marks?.map((m, i) => {
          const [x, y] = point(m.at, 118).split(" ").map(Number);
          return (
            <g key={m.at} className="k-pin" data-on={beat >= 0} style={{ transitionDelay: `${i * 130}ms` }}>
              <circle cx={x} cy={y} r={m === near ? 9 : 6} fill={m === near ? "var(--gold)" : "#0b0d14"} stroke="var(--gold)" strokeWidth={2} />
            </g>
          );
        })}
        <path d={`M${point(hour, 74)}L${point(hour, 156)}`} stroke="var(--gold)" strokeWidth={2.4} />
        <text x={200} y={204} fontSize={42} textAnchor="middle" className="k-big" fill="var(--gold)">
          {say(hour)}
        </text>
        <text x={200} y={228} fontSize={17} textAnchor="middle" className="k-word" fill="#b4b7c1">
          {d.words.india}
        </text>
        <T x={200} y={418} size={22} big>
          {near?.name ?? inside?.name ?? ""}
        </T>
      </Frame>
      <GripBar grip={{ label: d.words.now, min: 0, max: 23.5, step: 0.5, start: 18, show: say(hour) }} value={hour} onChange={setHour} />
    </>
  );
}
