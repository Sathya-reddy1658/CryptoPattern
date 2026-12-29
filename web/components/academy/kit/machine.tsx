"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar, spell } from "./grip";
import { Frame, T } from "./solid";

/** size: loss ÷ (stop% + costs%). wipe: 100 ÷ leverage. rsi: from average gain and average loss. left: first minus the others. */
const SUMS = {
  size: ([risk, stop, costs = 0]: number[]) => risk / ((stop + costs) / 100),
  wipe: ([x]: number[]) => 100 / x,
  rsi: ([gain, loss]: number[]) => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)),
  average: (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length,
  total: (v: number[]) => v.reduce((a, b) => a + b, 0),
  left: ([first, ...rest]: number[]) => first - rest.reduce((a, b) => a + b, 0),
};

/** Numbers drop in, the answer rolls out. */
export default function Machine({ d, alt }: ArtProps<"machine">) {
  const [values, setValues] = useState(d.inputs.map((i) => i.start));
  const answer = SUMS[d.sum](values);
  const n = d.inputs.length;
  const wide = Math.min(112, 384 / n - 8);
  const shown = spell(d.out.show, Math.abs(answer) >= 100 ? Math.round(answer) : Math.round(answer * 10) / 10);
  return (
    <>
      <Frame alt={alt} tall={330}>
        {d.inputs.map((g, i) => {
          const x = 200 + (i - (n - 1) / 2) * (wide + 10);
          return (
            <g key={g.label}>
              <path d={`M${x} 52C${x} 84 ${200 + (x - 200) * 0.45} 74 ${200 + (x - 200) * 0.45} 112`} stroke="var(--gold)" strokeWidth={8} fill="none" />
              <rect x={x - wide / 2 + 3} y={11} width={wide} height={44} fill="#000" opacity={0.4} />
              <rect x={x - wide / 2} y={8} width={wide} height={44} fill="#f0e6d4" />
              <text x={x} y={38} fontSize={n > 4 ? 19 : 25} textAnchor="middle" className="k-big" fill="#17100a">
                {spell(g.show, values[i])}
              </text>
            </g>
          );
        })}
        <path d="M50 122L78 104H378L350 122Z" fill="color-mix(in oklab, var(--room) 60%, #fff)" />
        <path d="M350 122L378 104V206L350 224Z" fill="color-mix(in oklab, var(--room) 42%, #000)" />
        <rect x={50} y={122} width={300} height={102} fill="var(--room)" />
        {[112, 200, 288].map((x, i) => (
          <g key={x} transform={`translate(${x} 172)`}>
            <g key={values.join()} className="k-gear" style={{ animationDirection: i % 2 ? "reverse" : "normal" }}>
              <path d="M-6 -36h12v72h-12zM-36 -6h72v12h-72z" fill="#17100a" />
              <path d="M-6 -36h12v72h-12zM-36 -6h72v12h-72z" fill="#17100a" transform="rotate(45)" />
              <circle r={25} fill="#17100a" />
              <circle r={10} fill="var(--gold)" />
            </g>
          </g>
        ))}
        <path d="M172 224h56l12 18h-80z" fill="#17100a" />
        <text key={shown} x={200} y={302} fontSize={66} textAnchor="middle" className="k-huge k-pop" fill="var(--gold)">
          {shown}
        </text>
        <T x={200} y={326} size={18}>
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
