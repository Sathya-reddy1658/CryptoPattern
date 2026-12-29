"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";

/** A whole coin as a wall of squares. The rupees in your hand light up only so many. */
export default function Field({ d, beat }: ArtProps<"field">) {
  const [rupees, setRupees] = useState(d.grip.start);
  const total = d.cols * d.rows;
  const lit = Math.max(1, Math.round(rupees / d.cell));
  const full = Math.floor(lit / d.cols);
  const [w, h] = [400 / d.cols, 400 / d.cols];
  const tall = h * d.rows;
  // The first square sits in the middle, so one square alone is easy to find.
  const row = Math.floor(d.rows / 2);
  const col = Math.floor(d.cols * 0.5);
  const ratio = d.grip.max / d.grip.min;
  const scale = { from: (v: number) => Math.log(v / d.grip.min) / Math.log(ratio), to: (p: number) => (p >= 1 ? d.grip.max : Math.max(d.cell, Math.round((d.grip.min * ratio ** p) / d.cell) * d.cell)) };
  return (
    <div className="k-field">
      <div className="k-wall" data-near={beat < 0}>
        <svg viewBox={`0 0 400 ${tall}`} role="img" aria-label={`${d.words.whole}. ${d.words.yours}: ${lit.toLocaleString("en-IN")} / ${total.toLocaleString("en-IN")}`}>
          <defs>
            <pattern id="k-cells" width={w} height={h} patternUnits="userSpaceOnUse">
              <rect width={w * 0.8} height={h * 0.8} fill="var(--room)" opacity="0.62" />
            </pattern>
          </defs>
          <rect width={400} height={tall} fill="url(#k-cells)" />
          {lit === 1 ? (
            <>
              <rect x={col * w} y={row * h} width={w * 0.8} height={h * 0.8} fill="var(--gold)" />
              <circle cx={(col + 0.4) * w} cy={(row + 0.4) * h} r={9} fill="none" stroke="var(--gold)" strokeWidth={1.4} className="k-ping" />
            </>
          ) : (
            <g fill="var(--gold)">
              <rect width={400} height={full * h} y={tall - full * h} />
              <rect width={(lit % d.cols) * w} height={h} y={tall - (full + 1) * h} />
            </g>
          )}
        </svg>
        <p className="k-wall-word">{d.words.whole}</p>
        <p className="k-wall-yours num" data-one={lit === 1}>
          {d.words.yours}
          <b>
            {lit.toLocaleString("en-IN")} <small>/ {total.toLocaleString("en-IN")}</small>
          </b>
        </p>
      </div>
      <GripBar grip={d.grip} value={rupees} onChange={setRupees} scale={scale} />
    </div>
  );
}
