"use client";

import { useState } from "react";
import { walkThrough } from "@/lib/ui/walk";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Candle, Frame, Grid, T } from "./frame";

const [PRICE, FULL] = [120, 236];
const candles = walkThrough([4, -9, 6, -5, 10, -3, 0], 5, 9);
const y = (p: number) => PRICE - p * 2.6;

/** The price stands still. The leverage in your hand pulls the line where you are wiped out up to it. */
export default function Wall({ d, beat, alt }: ArtProps<"wall">) {
  const [x, setX] = useState(d.grip.start);
  const gap = Math.min(1, 1 / x);
  const line = beat < 0 ? 380 : PRICE + 12 + Math.min(FULL, (gap / 0.5) * FULL);
  return (
    <>
      <Frame alt={alt} tall={392}>
        <defs>
          <linearGradient id="k-out" x2={0} y2={1}>
            <stop stopColor="var(--down)" stopOpacity={0.3} />
            <stop offset={0.6} stopColor="var(--down)" stopOpacity={0.02} />
          </linearGradient>
          <clipPath id="k-floor">
            <path d="M0 0H400V392H0Z" />
          </clipPath>
        </defs>
        <T x={0} y={18} anchor="start" ink="var(--soft)">
          {d.grip.label}
        </T>
        <text x={-1} y={66} fontSize={54} className="k-huge" fill="#ece7dc">
          {x}x
        </text>
        <text x={400} y={66} fontSize={54} textAnchor="end" className="k-huge" fill="var(--down-text)">
          {(gap * 100).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%
        </text>
        <T x={400} y={18} anchor="end" ink="var(--soft)">
          {d.words.gap}
        </T>
        <Grid y={84} h={300} rows={8} cols={10} />
        <g clipPath="url(#k-floor)">
          <g className="k-glide" style={{ transform: `translate(0px, ${line}px)` }}>
            <rect width={400} height={320} fill="url(#k-out)" />
            <path d="M0 0H400" stroke="var(--down)" strokeWidth={2} />
          </g>
        </g>
        {candles.map((c, i) => (
          <Candle key={i} x={8 + i * (300 / candles.length)} w={6.4} high={y(c.high)} low={y(c.low)} open={y(c.open)} close={y(c.close)} />
        ))}
        <path d={`M0 ${PRICE}H400`} stroke="var(--gold)" strokeWidth={1.4} strokeDasharray="5 5" />
        <T x={400} y={PRICE - 9} anchor="end" ink="var(--gold)">
          {d.words.price}
        </T>
        <g className="k-glide" style={{ transform: `translate(0px, ${Math.min(line, 366)}px)` }}>
          <T x={0} y={21} anchor="start" size={18} ink="var(--down-text)">
            {d.words.wall}
          </T>
        </g>
      </Frame>
      <GripBar grip={d.grip} value={x} onChange={setX} />
    </>
  );
}
