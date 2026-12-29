"use client";

import { useState } from "react";
import { seeded } from "@/lib/ui/random";
import type { ArtProps } from "./art";
import { Frame, Grid, T } from "./frame";

const x = (i: number) => 4 + i * 3.94;
/** A hundred trades decided by pure chance: the running result above, every win and loss below. Long runs come by themselves. */
export default function Toss({ d, beat, alt }: ArtProps<"toss">) {
  const [seed, setSeed] = useState(11);
  const rand = seeded(seed);
  const wins = Array.from({ length: 100 }, () => rand() < 0.5);
  let [best, from] = [0, 0];
  for (let i = 0, start = 0; i < 100; i++) {
    if (i && wins[i] !== wins[i - 1]) start = i;
    if (i - start + 1 > best) [best, from] = [i - start + 1, start];
  }
  const sums = wins.reduce<number[]>((a, w) => [...a, a.at(-1)! + (w ? 1 : -1)], [0]);
  const [low, high] = [Math.min(...sums, -4), Math.max(...sums, 4)];
  const y = (v: number) => 26 + ((high - v) / (high - low)) * 200;
  return (
    <>
      <Frame alt={alt} tall={372}>
        <Grid y={26} h={200} rows={5} cols={10} />
        <path d={`M0 ${y(0)}H400`} stroke="#ece7dc" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="4 6" />
        <rect x={x(from) - 2} y={20} width={best * 3.94} height={292} fill="var(--gold)" opacity={0.14} />
        <path key={seed} d={sums.map((v, i) => `${i ? "L" : "M"}${x(i - 0.5).toFixed(1)} ${y(v).toFixed(1)}`).join("")} pathLength={1} fill="none" stroke="#ece7dc" strokeWidth={1.8} strokeLinejoin="round" className="k-draw k-run" data-on={beat >= 0} />
        {wins.map((w, i) => (
          <path key={i} d={`M${x(i)} 276v${w ? -26 : 26}`} stroke={w ? "var(--up)" : "var(--down)"} strokeWidth={2.3} opacity={i >= from && i < from + best ? 1 : 0.55} />
        ))}
        <path d="M0 276H400" stroke="#fff" strokeOpacity={0.2} strokeWidth={0.8} />
        <T x={0} y={346} anchor="start" size={27} big ink="var(--gold)">
          {d.words.run.replace("{n}", String(best))}
        </T>
        <T x={400} y={344} anchor="end" size={16} ink="var(--soft)">
          {`${wins.filter(Boolean).length} ${d.words.heads} · ${wins.filter((w) => !w).length} ${d.words.tails}`}
        </T>
      </Frame>
      <p className="mt-2">
        <button type="button" className="btn btn-solid" onClick={() => setSeed((s) => s + 7)}>
          {d.words.again}
        </button>
      </p>
    </>
  );
}
