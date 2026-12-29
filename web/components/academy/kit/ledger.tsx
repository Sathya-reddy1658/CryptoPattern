"use client";

import type { ArtProps } from "./art";
import { Frame, HAIR, T } from "./frame";

const LINE = 38;
/** One list, many copies. Beat 1 writes your line in all of them; beat 2 shows whose name is really on it. */
export default function Ledger({ d, beat, alt }: ArtProps<"ledger">) {
  const swapped = beat >= 2;
  const tall = 58 + (d.rows.length + 1) * LINE;
  const copy = (k: number) => (
    <g key={k} transform={`translate(${k * 32} ${76 - k * 34})`} opacity={1 - k * 0.32}>
      <rect width={332} height={tall} fill="#0d1018" stroke={HAIR} />
      <path d="M0 40H332" stroke={HAIR} />
      <T x={16} y={26} anchor="start" size={16} ink="var(--soft)">
        {d.head[0]}
      </T>
      <T x={316} y={26} anchor="end" size={16} ink="var(--soft)">
        {d.head[1]}
      </T>
      {d.rows.map(([who, much], i) => (
        <g key={who} transform={`translate(0 ${40 + (i + 1) * LINE})`}>
          <path d="M16 0H316" stroke="#fff" strokeOpacity={0.08} />
          <T x={16} y={-13} anchor="start">
            {who}
          </T>
          <T x={316} y={-13} anchor="end">
            {much}
          </T>
        </g>
      ))}
      <g transform={`translate(0 ${40 + d.rows.length * LINE})`}>
        <g className="k-write" data-on={beat >= 1} style={{ transitionDelay: `${k * 260}ms` }}>
          <rect width={332} height={LINE + 8} fill="var(--gold)" opacity={0.13} />
          <path d={`M1 0v${LINE + 8}`} stroke="var(--gold)" strokeWidth={2} />
          <T x={16} y={30} anchor="start" size={20} big ink="var(--gold)">
            {swapped && k === 0 ? d.other : d.mine[0]}
          </T>
          <T x={316} y={30} anchor="end" size={20} big ink="var(--gold)">
            {d.mine[1]}
          </T>
        </g>
      </g>
    </g>
  );
  return (
    <Frame alt={alt} tall={tall + 112}>
      {[2, 1, 0].map(copy)}
      <T x={0} y={tall + 104} anchor="start" ink="var(--soft)">
        {d.note}
      </T>
    </Frame>
  );
}
