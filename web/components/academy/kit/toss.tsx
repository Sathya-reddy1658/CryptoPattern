"use client";

import { useState } from "react";
import { seeded } from "@/lib/ui/random";
import type { ArtProps } from "./art";
import { Frame, T } from "./solid";

/** Pure luck, a hundred times. Long runs come by themselves. */
export default function Toss({ d, beat, alt }: ArtProps<"toss">) {
  const [seed, setSeed] = useState(11);
  const rand = seeded(seed);
  const sides = Array.from({ length: 100 }, () => rand() < 0.5);
  let [best, from] = [0, 0];
  for (let i = 0, start = 0; i < 100; i++) {
    if (i && sides[i] !== sides[i - 1]) start = i;
    if (i - start + 1 > best) [best, from] = [i - start + 1, start];
  }
  return (
    <>
      <Frame alt={alt}>
        {sides.map((s, i) => {
          const [x, y] = [22 + (i % 10) * 39.5, 22 + Math.floor(i / 10) * 33];
          const run = i >= from && i < from + best;
          return (
            <g key={`${seed}-${i}`} className={beat < 0 ? "" : "k-flip"} style={{ animationDelay: `${i * 9}ms` }}>
              <ellipse cx={x + 2} cy={y + 4} rx={14} ry={13} fill="#000" opacity={0.4} />
              <ellipse cx={x} cy={y} rx={14} ry={13} fill={s ? "var(--up)" : "var(--down)"} opacity={run ? 1 : 0.34} />
              {run && <ellipse cx={x} cy={y} rx={18} ry={16} fill="none" stroke="var(--gold)" strokeWidth={4} />}
            </g>
          );
        })}
        <T x={10} y={380} anchor="start" size={25} big ink="var(--gold)">
          {d.words.run.replace("{n}", String(best))}
        </T>
        <T x={390} y={380} anchor="end" size={17}>
          {`${sides.filter(Boolean).length} ${d.words.heads} · ${sides.filter((s) => !s).length} ${d.words.tails}`}
        </T>
      </Frame>
      <p className="text-center">
        <button type="button" className="btn btn-solid" onClick={() => setSeed((s) => s + 7)}>
          {d.words.again}
        </button>
      </p>
    </>
  );
}
