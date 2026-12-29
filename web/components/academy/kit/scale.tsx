"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Box, Frame, T } from "./solid";

/** Trade size on one side, the loss on the other. Moving the stop changes the first and never the second. */
export default function Scale({ d, alt }: ArtProps<"scale">) {
  const [stop, setStop] = useState(d.grip.start);
  const size = d.risk / ((stop + d.costs) / 100);
  const most = d.risk / ((d.grip.min + d.costs) / 100);
  const side = 40 + 110 * Math.sqrt(size / most);
  const lean = -9 * Math.sqrt(size / most) + 4;
  return (
    <>
      <Frame alt={alt}>
        <path d="M200 262L248 372H152Z" fill="var(--room)" />
        <path d="M200 262L248 372L270 358L214 254Z" fill="color-mix(in oklab, var(--room) 45%, #000)" />
        <g className="k-glide" style={{ transform: `rotate(${lean}deg)`, transformOrigin: "200px 262px" }}>
          <path d="M14 262H386l12 -8H26Z" fill="#fff" />
          <rect x={14} y={262} width={372} height={11} fill="#b9b1a2" />
          <Box x={104 - side / 2} y={262} w={side} h={side} d={side * 0.34} ink="var(--gold)" />
          <Box x={300} y={262} w={40} h={40} d={14} ink="var(--down)" />
        </g>
        <T x={12} y={26} anchor="start" size={18} ink="var(--room-2)">
          {d.words.trade}
        </T>
        <text x={10} y={76} fontSize={54} className="k-huge" fill="var(--gold)">
          ₹{Math.round(size).toLocaleString("en-IN")}
        </text>
        <T x={390} y={26} anchor="end" size={18} ink="var(--room-2)">
          {d.words.loss}
        </T>
        <text x={390} y={76} fontSize={54} textAnchor="end" className="k-huge" fill="var(--down-text)">
          ₹{d.risk.toLocaleString("en-IN")}
        </text>
      </Frame>
      <GripBar grip={d.grip} value={stop} onChange={setStop} />
    </>
  );
}
