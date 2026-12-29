"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, Grid, T } from "./frame";

/** The balance falls, and has to climb back to the same line. Below, both moves as measures: the way back is longer. */
export default function Climb({ d, alt }: ArtProps<"climb">) {
  const [fall, setFall] = useState(d.grip.start);
  const back = (f: number) => (f / (100 - f)) * 100;
  const most = back(d.grip.max);
  const low = 40 + fall * 1.7;
  const down = [0, 0.16, 0.12, 0.38, 0.33, 0.62, 0.55, 0.84, 0.78, 1].map((v, i) => `${i ? "L" : "M"}${(i * 13.4).toFixed(1)} ${(40 + (low - 40) * v).toFixed(1)}`).join("");
  const bar = (y: number, long: number, ink: string) => (
    <>
      <path d={`M0 ${y}H400`} stroke="#fff" strokeOpacity={0.12} />
      <rect y={y - 2.5} width={400} height={5} fill={ink} className="k-glide" style={{ transform: `scaleX(${Math.max(0.004, long / most)})` }} />
    </>
  );
  return (
    <>
      <Frame alt={alt} tall={392}>
        <Grid y={24} h={188} rows={5} cols={10} />
        <path d="M0 40H400" stroke="#ece7dc" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="4 6" />
        <path d={down} fill="none" stroke="var(--down)" strokeWidth={2.4} strokeLinejoin="round" />
        <path d={`M120.6 ${low}L392 40`} stroke="var(--up)" strokeWidth={2} strokeDasharray="7 6" />
        <circle cx={120.6} cy={low} r={4.5} fill="#090b11" stroke="#ece7dc" strokeWidth={2} />
        <circle cx={392} cy={40} r={4.5} fill="#090b11" stroke="var(--up)" strokeWidth={2} />
        <text x={-1} y={272} fontSize={44} className="k-huge" fill="var(--down-text)">
          −{fall}%
        </text>
        <T x={400} y={268} anchor="end" size={18} ink="var(--soft)">
          {d.words.fall}
        </T>
        {bar(288, fall, "var(--down)")}
        <text x={-1} y={360} fontSize={64} className="k-huge" fill="var(--up)">
          +{back(fall).toLocaleString("en-IN", { maximumFractionDigits: 0 })}%
        </text>
        <T x={400} y={354} anchor="end" size={18} ink="var(--soft)">
          {d.words.back}
        </T>
        {bar(380, back(fall), "var(--up)")}
      </Frame>
      <GripBar grip={d.grip} value={fall} onChange={setFall} />
    </>
  );
}
