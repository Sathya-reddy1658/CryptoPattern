"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { percent } from "@/lib/ui/i18n";

export interface PatternCard {
  slug: string;
  name: string;
  href: string;
  direction: "bullish" | "bearish" | "neutral";
  kind: "candlestick" | "chart";
  up: string;
  down: string;
  lines: string;
  cases: number;
  worked: number | null;
  failed: number | null;
  chance: number | null;
  average: number | null;
  few: boolean;
}
export interface LibraryWords {
  search: string;
  all: string;
  bullish: string;
  bearish: string;
  neutral: string;
  candlestick: string;
  chart: string;
  above: string;
  below: string;
  few: string;
  cases: string;
  worked: string;
  failed: string;
  chance: string;
  average: string;
  compare: string;
  pickOne: string;
  clear: string;
  none: string;
  direction: string;
  kind: string;
  result: string;
}
type Filter = "direction" | "kind" | "result";

const groupOf = (p: PatternCard) => (p.few || p.worked === null || p.chance === null ? "few" : p.worked > p.chance ? "above" : "below");
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${percent(Math.abs(v), 2)}`;

export function Shape({ p, className = "" }: { p: Drawing; className?: string }) {
  return (
    <svg viewBox="0 0 160 90" aria-hidden preserveAspectRatio="none" className={`pattern-shape ${className}`}>
      <path d={p.up} fill="var(--up)" />
      <path d={p.down} fill="var(--down)" />
      <path d={p.lines} stroke="var(--gold)" strokeWidth={1.4} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
type Drawing = { up: string; down: string; lines: string };

/** All 45. Touch a card and it builds itself. Pick two to compare. */
export function Library({ patterns, words: w }: { patterns: PatternCard[]; words: LibraryWords }) {
  const [text, setText] = useState("");
  const [on, setOn] = useState<Partial<Record<Filter, string>>>({});
  const [pair, setPair] = useState<string[]>([]);
  const query = useDeferredValue(text.trim().toLowerCase());
  const shown = patterns.filter((p) => (!query || p.name.toLowerCase().includes(query)) && (!on.direction || p.direction === on.direction) && (!on.kind || p.kind === on.kind) && (!on.result || groupOf(p) === on.result));
  const filters: [Filter, string, [string, string][]][] = [
    ["direction", w.direction, [["bullish", w.bullish], ["bearish", w.bearish], ["neutral", w.neutral]]],
    ["kind", w.kind, [["candlestick", w.candlestick], ["chart", w.chart]]],
    ["result", w.result, [["above", w.above], ["below", w.below], ["few", w.few]]],
  ];
  const toggle = (slug: string) => setPair((old) => (old.includes(slug) ? old.filter((s) => s !== slug) : [...old, slug].slice(-2)));
  const two = pair.map((s) => patterns.find((p) => p.slug === s)!);

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[20rem_1fr] lg:items-end">
        <label className="font-semibold">
          {w.search}
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} className="field mt-2" />
        </label>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {filters.map(([key, name, options]) => (
            <div key={key} role="group" aria-label={name} className="flex flex-wrap gap-2">
              {options.map(([value, label]) => (
                <button key={value} type="button" className="chip" aria-pressed={on[key] === value} onClick={() => setOn({ ...on, [key]: on[key] === value ? undefined : value })}>
                  {label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="num mt-6 text-muted">
        {shown.length ? `${shown.length} / ${patterns.length}` : w.none}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-7 xl:grid-cols-5">
        {shown.map((p) => (
          <li key={p.slug} className="pattern-card">
            <Link href={p.href} className="block">
              <Shape p={p} className="h-32 w-full md:h-36" />
              <span className="display mt-3 block text-lg leading-tight md:text-xl">{p.name}</span>
              <span className="num mt-1.5 block text-base">
                {p.few || p.worked === null ? (
                  <span className="text-muted">{w.few}</span>
                ) : (
                  <>
                    {w.worked} {percent(p.worked, 1)}
                    <span className="block text-sm text-muted">
                      {w.chance} {percent(p.chance ?? 0, 1)}
                    </span>
                  </>
                )}
              </span>
            </Link>
            <button type="button" aria-pressed={pair.includes(p.slug)} aria-label={`${w.compare}: ${p.name}`} onClick={() => toggle(p.slug)} className="mt-1 min-h-11 text-base font-semibold text-room-2 underline decoration-1 underline-offset-4 aria-pressed:text-gold">
              {pair.includes(p.slug) ? `✓ ${w.compare}` : w.compare}
            </button>
          </li>
        ))}
      </ul>
      {two.length > 0 && (
        <div role="region" aria-label={w.compare} className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 bg-[#14121f] shadow-[inset_0_2px_0_var(--room),0_-20px_60px_#000] lg:bottom-0">
          <div className="shell grid grid-cols-2 gap-6 py-4">
            {two.map((p) => (
              <div key={p.slug} className="num min-w-0">
                <div className="flex items-center gap-4">
                  <Shape p={p} className="h-14 w-24 max-sm:hidden" />
                  <Link href={p.href} className="display truncate text-lg md:text-2xl">
                    {p.name}
                  </Link>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-4 md:text-base">
                  {[
                    [w.cases, p.cases.toLocaleString("en-IN")],
                    [w.worked, p.worked === null ? "–" : percent(p.worked, 1)],
                    [w.failed, p.failed === null ? "–" : percent(p.failed, 1)],
                    [w.average, p.average === null ? "–" : signed(p.average)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
                {p.few && <p className="text-sm text-gold">{w.few}</p>}
              </div>
            ))}
            {two.length === 1 && <p className="self-center">{w.pickOne}</p>}
          </div>
          <button type="button" onClick={() => setPair([])} className="absolute right-3 top-1 min-h-11 px-3 font-semibold">
            {w.clear}
          </button>
        </div>
      )}
    </div>
  );
}
