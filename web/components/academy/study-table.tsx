"use client";

import Link from "next/link";
import { useState } from "react";
import { percent } from "@/lib/ui/i18n";
import type { PatternCard } from "@/components/patterns/library";

/** The numbers of one pattern, without its drawing. */
export type BoardRow = Omit<PatternCard, "up" | "down" | "lines">;

export interface BoardWords {
  cases: string;
  worked: string;
  failed: string;
  chance: string;
  average: string;
  few: string;
  sort: string;
}
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${percent(Math.abs(v), 2)}`;

/** The whole study as bars: worked from the left, failed from the right, chance as a gold tick. */
export function StudyTable({ rows, words: w }: { rows: BoardRow[]; words: BoardWords }) {
  const [by, setBy] = useState<"worked" | "failed" | "average" | "cases">("average");
  const sorted = [...rows].sort((a, b) => (b[by] ?? -9) - (a[by] ?? -9));
  return (
    <div className="study-board">
      <div role="group" aria-label={w.sort} className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-muted">{w.sort}</span>
        {(["average", "worked", "failed", "cases"] as const).map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={by === k} onClick={() => setBy(k)}>
            {w[k]}
          </button>
        ))}
      </div>
      <ol className="mt-6">
        {sorted.map((p) => (
          <li key={p.slug} className={`grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 border-b border-rule py-3.5 md:grid-cols-[14rem_1fr_7rem] ${p.few ? "opacity-75" : ""}`}>
            <span>
              <Link href={p.href} className="font-semibold underline decoration-room decoration-2 underline-offset-4 hover:text-room-2">
                {p.name}
              </Link>
              <span className="num block text-sm text-muted">
                {p.cases.toLocaleString("en-IN")} {w.cases.toLowerCase()}
                {p.few && <span className="text-gold"> · {w.few}</span>}
              </span>
            </span>
            <span className="num text-right text-lg font-semibold md:order-3">
              <span className="sr-only">{w.average} </span>
              {p.average === null ? "–" : signed(p.average)}
            </span>
            {p.worked !== null && p.failed !== null && (
              <span className="num max-md:col-span-2 md:order-2">
                <span className="relative flex h-6 justify-between bg-[#2a2b33]">
                  <span className="bg-up" style={{ width: `${p.worked * 100}%` }} />
                  <span className="bg-down" style={{ width: `${p.failed * 100}%` }} />
                  <span aria-hidden className="absolute -inset-y-1 w-0.5 bg-gold outline-1 outline-black" style={{ left: `${(p.chance ?? 0) * 100}%` }} />
                </span>
                <span className="mt-1 flex justify-between text-sm">
                  <span>
                    {w.worked} {percent(p.worked, 1)}
                  </span>
                  <span className="text-gold">
                    {w.chance} {percent(p.chance ?? 0, 1)}
                  </span>
                  <span>
                    {w.failed} {percent(p.failed, 1)}
                  </span>
                </span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
