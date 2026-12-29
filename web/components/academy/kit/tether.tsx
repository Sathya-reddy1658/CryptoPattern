"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, T } from "./solid";

/** Pull the big one down and the small ones come along, each by its own strength. */
export default function Tether({ d, beat, alt }: ArtProps<"tether">) {
  const [value, setValue] = useState(d.grip.start);
  const span = Math.max(Math.abs(d.grip.min), Math.abs(d.grip.max));
  const top = Math.max(1, ...d.small.map((s) => s.pull));
  const drop = (pull: number) => (beat < 0 ? 0 : (-value / span) * 150 * (pull / top));
  const middle = d.grip.min < 0 && d.grip.max > 0 ? 170 : 96;
  const by = middle + drop(1);
  return (
    <>
      <Frame alt={alt}>
        <path d={`M0 ${middle}H400`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 8" />
        {d.small.map((s, i) => {
          const x = 158 + (i * 218) / Math.max(1, d.small.length - 1);
          const y = middle + drop(s.pull) + 26;
          return (
            <g key={s.name}>
              <path d={`M66 ${by}Q${(66 + x) / 2} ${Math.max(by, y) + 34} ${x} ${y}`} stroke="#fff" strokeOpacity={0.75} strokeWidth={2.5} fill="none" />
              <g className="k-glide" style={{ transform: `translate(${x}px, ${y}px)`, transitionDelay: `${40 + i * 45}ms` }}>
                <circle r={20} fill="var(--room)" />
                <circle cx={-6} cy={-7} r={7} fill="#fff" opacity={0.4} />
                <T x={0} y={42} size={17}>
                  {s.name}
                </T>
                <T x={0} y={62} size={16} ink={value < 0 ? "var(--down-text)" : "var(--up)"}>
                  {s.show ?? `${(value * s.pull).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`}
                </T>
              </g>
            </g>
          );
        })}
        <g className="k-glide" style={{ transform: `translate(66px, ${by}px)` }}>
          <circle cx={4} cy={6} r={52} fill="#000" opacity={0.35} />
          <circle r={52} fill="#ff8a1f" />
          <circle cx={-17} cy={-19} r={17} fill="#fff" opacity={0.35} />
          <text y={8} fontSize={23} textAnchor="middle" className="k-big" fill="#17100a">
            {d.big}
          </text>
        </g>
      </Frame>
      <GripBar grip={d.grip} value={value} onChange={setValue} />
    </>
  );
}
