"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { TriesWords } from "@/lib/ui/stories/tries";
import { End, Sums } from "./hands";

export type Tested = { total: number; worked: number; failed: number; chance: number };
/** Every case of one of our tests as a small mark. The reader lays the line of random entries over them. */
export function Tries({ w, of, end, why, tag }: { w: TriesWords; of: Tested; end: string; why: string; tag: string }) {
  const [line, setLine] = useState(false);
  const [a, b, r] = [of.worked, of.failed, of.chance].map((share) => Math.round(share * of.total));
  const c = of.total - a - b;
  const wide = of.total > 400 ? 50 : 25;
  const cell = 600 / wide;
  const marks = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `M${((from + i) % wide) * cell + 2} ${Math.floor((from + i) / wide) * cell + 2}h${cell - 4}v${cell - 4}h-${cell - 4}z`).join("");
  const [col, row] = [(r % wide) * cell, Math.floor(r / wide) * cell];
  const n = (v: number) => v.toLocaleString("en-IN");
  return (
    <figure className="tries side">
      <Sums rows={[{ name: w.worked, sum: n(a), ink: "gold" }, { name: w.failed, sum: n(b), ink: "down" }]} />
      <svg viewBox={`-2 -2 604 ${Math.ceil(of.total / wide) * cell + 4}`} role="img" aria-label={fill(w.alt, { n: n(of.total), a: n(a), b: n(b), c: n(c), r: n(r) })}>
        <path d={marks(0, a)} fill="var(--gold)" fillOpacity={0.85} />
        <path d={marks(a, a + b)} fill="var(--down)" fillOpacity={0.5} />
        <path d={marks(a + b, of.total)} fill="#4a5068" />
        {line && <path d={`M0 ${row + cell}H${col}V${row}H600`} fill="none" stroke="#f6f1e8" strokeWidth={5} />}
      </svg>
      <button type="button" className="hold needs-hand" aria-pressed={line} onClick={() => setLine(!line)}>
        {line ? w.hide : w.show}
      </button>
      <p className="tries-say" aria-live="polite">
        {line && (
          <>
            {w.random}: <b className="num">{n(r)}</b>
          </>
        )}
      </p>
      <p className="note">
        {tag}. {w.rest}: <span className="num">{n(c)}</span>
      </p>
      <End end={end} why={why} />
    </figure>
  );
}
