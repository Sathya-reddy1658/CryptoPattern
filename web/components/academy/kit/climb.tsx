"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, T } from "./solid";

/** A ball falls into a hole. The way out grows faster than the way in. */
export default function Climb({ d, alt }: ArtProps<"climb">) {
  const [fall, setFall] = useState(d.grip.start);
  const back = (fall / (100 - fall)) * 100;
  const deep = 20 + Math.min(80, fall) * 1.9;
  const wall = 20 + Math.min(330, back * 2.1);
  const floor = 372;
  return (
    <>
      <Frame alt={alt}>
        <path d={`M0 ${floor - deep}H92C120 ${floor - deep} 128 ${floor} 158 ${floor}H242V400H0Z`} fill="var(--down)" className="k-shape" />
        <path d={`M242 ${floor}V${floor - wall}l22 -13H400V400H242Z`} fill="var(--up)" />
        <path d={`M242 ${floor}V${floor - wall}l22 -13V${floor - 13}Z`} fill="color-mix(in oklab, var(--up) 45%, #000)" />
        <path d={`M158 ${floor}H242V400H158Z`} fill="#17100a" />
        <circle cx={204} cy={floor - 22} r={22} fill="var(--gold)" />
        <circle cx={197} cy={floor - 30} r={7} fill="#fff" opacity={0.6} />
        <T x={10} y={Math.max(30, floor - deep - 62)} anchor="start" size={18}>
          {d.words.fall}
        </T>
        <text x={8} y={Math.max(76, floor - deep - 14)} fontSize={52} className="k-huge" fill="var(--down-text)">
          −{fall}%
        </text>
        <text x={392} y={Math.max(96, floor - wall - 26)} fontSize={62} textAnchor="end" className="k-huge" fill={wall > 262 ? "#17100a" : "var(--up)"}>
          +{back.toLocaleString("en-IN", { maximumFractionDigits: 0 })}%
        </text>
        <text x={392} y={Math.max(40, floor - wall - 82)} fontSize={18} textAnchor="end" className="k-word" fill={wall > 262 ? "#17100a" : "#f6f1e8"}>
          {d.words.back}
        </text>
      </Frame>
      <GripBar grip={d.grip} value={fall} onChange={setFall} />
    </>
  );
}
