"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, INK, T } from "./solid";

const say = (h: number) => `${Math.floor(h) % 12 || 12}${h % 1 ? `:${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : ""} ${h % 24 < 12 ? "am" : "pm"}`;
const point = (h: number, r: number) => {
  const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
  return `${(200 + Math.cos(a) * r).toFixed(1)} ${(196 + Math.sin(a) * r).toFixed(1)}`;
};
const slice = (from: number, to: number, r: number) => {
  const long = (to - from + 24) % 24 || 24;
  return `M${point(from, 52)}L${point(from, r)}A${r} ${r} 0 ${long > 12 ? 1 : 0} 1 ${point(from + long, r)}L${point(from + long, 52)}A52 52 0 ${long > 12 ? 1 : 0} 0 ${point(from, 52)}Z`;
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
        <circle cx={204} cy={206} r={158} fill="#000" opacity={0.3} />
        <circle cx={200} cy={196} r={158} fill="#f0e6d4" />
        {d.slices?.map((s, i) => (
          <path key={i} d={slice(s.from, s.to, beat < 0 ? 80 : 66 + 88 * ((s.share ?? 1) / most) ** 1.6)} fill={s === inside ? "var(--gold)" : INK[s.ink ?? "room"]} stroke="#f0e6d4" strokeWidth={4} className="k-slice" style={{ transitionDelay: `${i * 80}ms` }} />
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
          const [x, y] = point(m.at, 132).split(" ").map(Number);
          return (
            <g key={m.at} className="k-pin" data-on={beat >= 0} style={{ transitionDelay: `${i * 130}ms` }}>
              <circle cx={x} cy={y} r={m === near ? 20 : 14} fill={m === near ? "var(--gold)" : "var(--room)"} stroke="#17100a" strokeWidth={3} />
            </g>
          );
        })}
        <path d={`M200 196L${point(hour, 146)}`} stroke="#17100a" strokeWidth={7} strokeLinecap="round" />
        <circle cx={200} cy={196} r={50} fill="#17100a" />
        <text x={200} y={196} fontSize={25} textAnchor="middle" className="k-big" fill="var(--gold)">
          {say(hour)}
        </text>
        <text x={200} y={217} fontSize={16} textAnchor="middle" className="k-word" fill="#f6f1e8">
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
