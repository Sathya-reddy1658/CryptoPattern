"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, T } from "./solid";

const PRICE = 96;
const FULL = 262;
/** The price stands still. The leverage in your hand pulls the red wall up to it. */
export default function Wall({ d, beat, alt }: ArtProps<"wall">) {
  const [x, setX] = useState(d.grip.start);
  const gap = Math.min(1, 1 / x);
  const top = beat < 0 ? 400 : PRICE + 14 + Math.min(FULL, (gap / 0.5) * FULL);
  return (
    <>
      <Frame alt={alt}>
        {Array.from({ length: 11 }, (_, i) => {
          const [o, c] = [PRICE + Math.sin(i * 1.9) * 20 - 4, i === 10 ? PRICE : PRICE + Math.sin((i + 1) * 1.9) * 20 - 4];
          const ink = c <= o ? "var(--up)" : "var(--down)";
          return (
            <g key={i} transform={`translate(${12 + i * 26} 0)`}>
              <rect x={8} y={Math.min(o, c) - 9} width={3} height={Math.abs(o - c) + 18} fill={ink} />
              <rect y={Math.min(o, c)} width={17} height={Math.max(4, Math.abs(o - c))} fill={ink} />
              <path d={`M17 ${Math.min(o, c)}l5 -3v${Math.max(4, Math.abs(o - c))}l-5 3z`} fill={`color-mix(in oklab, ${ink} 45%, #000)`} />
            </g>
          );
        })}
        <path d={`M0 ${PRICE}H400`} stroke="var(--gold)" strokeWidth={3} />
        <T x={396} y={PRICE - 12} anchor="end" ink="var(--gold)" size={18}>
          {d.words.price}
        </T>
        <clipPath id="k-floor">
          <path d="M0 0H400V400H0Z" />
        </clipPath>
        <g clipPath="url(#k-floor)">
        <g className="k-glide" style={{ transform: `translate(0px, ${top}px)` }}>
          <path d="M0 0L22 -13H400V320H0Z" fill="color-mix(in oklab, var(--down) 62%, #fff)" />
          <rect width={400} height={320} fill="var(--down)" />
          {Array.from({ length: 13 }, (_, r) => (
            <path key={r} d={`M0 ${r * 24}H400M${r % 2 ? 0 : 34} ${r * 24}v24M${r % 2 ? 68 : 102} ${r * 24}v24M${r % 2 ? 136 : 170} ${r * 24}v24M${r % 2 ? 204 : 238} ${r * 24}v24M${r % 2 ? 272 : 306} ${r * 24}v24M${r % 2 ? 340 : 374} ${r * 24}v24`} stroke="#5c0a20" strokeWidth={2.5} opacity={0.55} />
          ))}
          <rect x={12} y={12} width={d.words.wall.length * 10 + 20} height={30} fill="#17100a" />
          <T x={22} y={33} anchor="start" size={18}>
            {d.words.wall}
          </T>
        </g>
        </g>
        <g className="k-glide" style={{ transform: `translate(0px, ${Math.max(PRICE + 50, (PRICE + Math.min(400, top)) / 2 + 18)}px)` }}>
          <text x={388} y={0} fontSize={58} textAnchor="end" className="k-huge" fill="#fff" stroke="#17100a" strokeWidth={7} paintOrder="stroke">
            {(gap * 100).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%
          </text>
          <text x={388} y={26} fontSize={18} textAnchor="end" className="k-word" fill="#fff" stroke="#17100a" strokeWidth={5} paintOrder="stroke">
            {d.words.gap}
          </text>
        </g>
        <text x={12} y={390} fontSize={92} className="k-huge" fill="#fff" stroke="#17100a" strokeWidth={8} paintOrder="stroke">
          {x}x
        </text>
      </Frame>
      <GripBar grip={d.grip} value={x} onChange={setX} />
    </>
  );
}
