"use client";

import { useState } from "react";
import { walkThrough } from "@/lib/ui/walk";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Candle, Frame, Grid, T } from "./frame";

const ENTRY = 196;
const candles = walkThrough([-26, -12, -30, -8, -20, 0], 5, 4);
const y = (p: number) => ENTRY - p * 1.9;

/** The stop moves, the trade gets bigger or smaller, the loss stays the same. */
export default function Scale({ d, alt }: ArtProps<"scale">) {
  const [stop, setStop] = useState(d.grip.start);
  const size = d.risk / ((stop + d.costs) / 100);
  const most = d.risk / ((d.grip.min + d.costs) / 100);
  const line = ENTRY + 14 + (stop / d.grip.max) * 164;
  return (
    <>
      <Frame alt={alt} tall={392}>
        <T x={0} y={18} anchor="start" ink="var(--soft)">
          {d.words.trade}
        </T>
        <text x={-2} y={72} fontSize={58} className="k-huge" fill="var(--gold)">
          ₹{Math.round(size).toLocaleString("en-IN")}
        </text>
        <T x={400} y={18} anchor="end" ink="var(--soft)">
          {d.words.loss}
        </T>
        <text x={400} y={72} fontSize={58} textAnchor="end" className="k-huge" fill="var(--down-text)">
          ₹{d.risk.toLocaleString("en-IN")}
        </text>
        <path d="M0 90H400" stroke="#fff" strokeOpacity={0.14} />
        <rect y={88} width={400} height={4} fill="var(--gold)" className="k-glide" style={{ transform: `scaleX(${size / most})` }} />
        <Grid y={112} h={272} rows={7} cols={10} />
        <rect x={214} y={ENTRY} width={186} height={line - ENTRY} fill="var(--down)" opacity={0.16} />
        {candles.map((c, i) => (
          <Candle key={i} x={8 + i * (204 / candles.length)} w={6.4} high={y(c.high)} low={y(c.low)} open={y(c.open)} close={y(c.close)} />
        ))}
        <path d={`M0 ${ENTRY}H400`} stroke="var(--gold)" strokeWidth={1.5} />
        <path d={`M0 ${line}H400`} stroke="var(--down)" strokeWidth={1.8} />
        <T x={400} y={ENTRY - 9} anchor="end" ink="var(--gold)">
          Entry
        </T>
        <T x={400} y={line + 20 > 388 ? line - 8 : line + 20} anchor="end" ink="var(--down-text)">
          Stop
        </T>
        <path d={`M226 ${ENTRY + 3}V${line - 3}M221 ${ENTRY + 3}h10M221 ${line - 3}h10`} stroke="#ece7dc" strokeWidth={1.1} />
        <T x={240} y={(ENTRY + line) / 2 + 8} anchor="start" size={24} big>
          {stop.toLocaleString("en-IN")}%
        </T>
      </Frame>
      <GripBar grip={d.grip} value={stop} onChange={setStop} />
    </>
  );
}
