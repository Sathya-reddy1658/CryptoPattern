"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar, spell } from "./grip";
import { Frame, T } from "./frame";

/** size: loss ÷ (stop% + costs%). wipe: 100 ÷ leverage. rsi: from average gain and average loss. left: first minus the others. */
const SUMS = {
  size: ([risk, stop, costs = 0]: number[]) => risk / ((stop + costs) / 100),
  wipe: ([x]: number[]) => 100 / x,
  rsi: ([gain, loss]: number[]) => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)),
  average: (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length,
  total: (v: number[]) => v.reduce((a, b) => a + b, 0),
  left: ([first, ...rest]: number[]) => first - rest.reduce((a, b) => a + b, 0),
};

/** Every number runs into one answer. Turn one, and see what it does to the result. */
export default function Machine({ d, alt }: ArtProps<"machine">) {
  const [values, setValues] = useState(d.inputs.map((i) => i.start));
  const answer = SUMS[d.sum](values);
  const n = d.inputs.length;
  const x = (i: number) => (n === 1 ? 200 : 46 + (i * 308) / (n - 1));
  const shown = spell(d.out.show, Math.abs(answer) >= 100 ? Math.round(answer) : Math.round(answer * 10) / 10);
  return (
    <>
      <Frame alt={alt} tall={270}>
        {d.inputs.map((g, i) => (
          <g key={g.label}>
            <path d={`M${x(i)} 46C${x(i)} 110 200 84 200 150`} stroke="var(--gold)" strokeOpacity={0.65} strokeWidth={1.4} fill="none" />
            <circle cx={x(i)} cy={46} r={3.4} fill="var(--gold)" />
            <T x={x(i)} y={32} size={n > 4 ? 20 : 28} big>
              {spell(g.show, values[i])}
            </T>
          </g>
        ))}
        <circle cx={200} cy={150} r={5} fill="#090b11" stroke="var(--gold)" strokeWidth={2} />
        <text key={shown} x={200} y={228} fontSize={80} textAnchor="middle" className="k-huge k-pop" fill="var(--gold)">
          {shown}
        </text>
        <T x={200} y={260} size={18} ink="var(--soft)">
          {d.out.name}
        </T>
      </Frame>
      <div className="k-grips">
        {d.inputs.map((g, i) => (
          <GripBar key={g.label} grip={g} value={values[i]} onChange={(v) => setValues((o) => o.map((x, k) => (k === i ? v : x)))} />
        ))}
      </div>
    </>
  );
}
