"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, T } from "./frame";

const TOP = 34;
/** A whole coin as a field of points. The rupees in your hand light only so many. */
export default function Field({ d, alt }: ArtProps<"field">) {
  const [rupees, setRupees] = useState(d.grip.start);
  const total = d.cols * d.rows;
  const lit = Math.max(1, Math.round(rupees / d.cell));
  const full = Math.floor(lit / d.cols);
  const cell = 400 / d.cols;
  const tall = cell * d.rows;
  // The first point sits near the middle, so one point alone is easy to find.
  const [col, row] = [Math.floor(d.cols * 0.36), Math.floor(d.rows * 0.42)];
  const [px, py] = [(col + 0.4) * cell, TOP + (row + 0.4) * cell];
  const ratio = d.grip.max / d.grip.min;
  const scale = { from: (v: number) => Math.log(v / d.grip.min) / Math.log(ratio), to: (p: number) => (p >= 1 ? d.grip.max : Math.max(d.cell, Math.round((d.grip.min * ratio ** p) / d.cell) * d.cell)) };
  return (
    <>
      <Frame alt={alt} tall={TOP + tall + 74}>
        <defs>
          <pattern id="k-cells" width={cell} height={cell} patternUnits="userSpaceOnUse" y={TOP}>
            <rect width={cell * 0.6} height={cell * 0.6} fill="#c9d2ff" opacity="0.3" />
          </pattern>
          <pattern id="k-lit" width={cell} height={cell} patternUnits="userSpaceOnUse" y={TOP}>
            <rect width={cell * 0.72} height={cell * 0.72} fill="var(--gold)" />
          </pattern>
          <radialGradient id="k-near" cx={px} cy={py} r={150} gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--gold)" stopOpacity={0.24} />
            <stop offset={1} stopColor="var(--gold)" stopOpacity={0} />
          </radialGradient>
        </defs>
        <T x={0} y={20} anchor="start" ink="var(--soft)">
          {d.words.whole}
        </T>
        <rect y={TOP} width={400} height={tall} fill="url(#k-cells)" />
        {lit === 1 ? (
          <>
            <rect y={TOP} width={400} height={tall} fill="url(#k-near)" />
            <path d={`M0 ${py}H${px - 9}M${px + 9} ${py}H400M${px} ${TOP}V${py - 9}M${px} ${py + 9}V${TOP + tall}`} stroke="var(--gold)" strokeOpacity={0.45} strokeWidth={0.8} />
            <circle cx={px} cy={py} r={9} fill="none" stroke="var(--gold)" strokeWidth={1.2} />
            <rect x={px - 1.6} y={py - 1.6} width={3.2} height={3.2} fill="var(--gold)" />
          </>
        ) : (
          <>
            <rect width={400} height={full * cell} y={TOP + tall - full * cell} fill="url(#k-lit)" />
            <rect width={(lit % d.cols) * cell} height={cell} y={TOP + tall - (full + 1) * cell} fill="url(#k-lit)" />
          </>
        )}
        <T x={0} y={TOP + tall + 58} anchor="start" size={18} ink="var(--soft)">
          {d.words.yours}
        </T>
        <text x={400} y={TOP + tall + 62} fontSize={50} textAnchor="end" className="k-huge" fill="var(--gold)">
          {lit.toLocaleString("en-IN")}
          <tspan fontSize={26} fill="#b4b7c1">{` / ${total.toLocaleString("en-IN")}`}</tspan>
        </text>
      </Frame>
      <GripBar grip={d.grip} value={rupees} onChange={setRupees} scale={scale} />
    </>
  );
}
