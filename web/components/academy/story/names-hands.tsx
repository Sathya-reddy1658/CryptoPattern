"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { NamesWords } from "@/lib/ui/stories/names";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

export type Flag = { candles: Ohlc[]; until: number; after: number };
/** Two real flags. Both look the same until the button is pressed. */
export function SameName({ w, flags, name }: { w: NamesWords["open"]; flags: Flag[]; name: string }) {
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="samename"
      name={name}
      done={done}
      w={w}
      art={
        <div className="twins" role="group" aria-label={w.alt}>
          {flags.map((f, i) => (
            <div key={i} aria-live="polite">
              <p>
                {w.dates[i]}
                <b className="num" data-ink={f.after < 0 ? "down" : "up"}>
                  {done && signed(f.after * 20_000)}
                </b>
              </p>
              <Plot of={f.candles} n={done ? f.candles.length : f.until + 1} alt="" front={({ x, y }) => <Dot x={x(f.until)} y={y(f.candles[f.until].close)} ink="var(--gold)" />} />
            </div>
          ))}
        </div>
      }
    >
      <button type="button" className="hold" onClick={() => setDone(true)}>
        {w.hand}
      </button>
    </Cold>
  );
}

// Each name with a small drawing of its shape, and the question it answers.
const SHAPES: [string, number, string][] = [
  ["Cup and handle", 1, "2,8 10,26 24,36 40,36 54,26 62,8 72,16 82,9 98,2"],
  ["Bear flag", 0, "2,2 28,34 40,24 52,30 64,20 76,27 98,40"],
  ["Rectangle", 2, "2,32 16,10 32,32 48,10 64,32 80,10 98,32"],
  ["Double bottom", 1, "2,2 24,36 48,16 72,36 98,8"],
  ["Pennant", 0, "2,40 34,4 44,24 56,8 66,20 76,12 98,2"],
  ["Head and shoulders", 1, "2,40 20,20 32,30 50,4 68,30 80,20 98,40"],
  ["Bull flag", 0, "2,40 28,6 40,16 52,10 64,21 76,15 98,2"],
  ["Symmetrical triangle", 2, "2,4 20,38 38,9 54,32 68,14 82,25 98,19"],
];
export function ThreeAsks({ w }: { w: NamesWords["three"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="threeasks">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <ul className="shape-list" aria-label={w.alt}>
        {SHAPES.map(([name, of, line]) => (
          <li key={name} data-lit={k === of} data-off={k !== undefined && k !== of}>
            <svg viewBox="0 0 100 42" aria-hidden>
              <polyline points={line} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function GivenBack({ w }: { w: NamesWords["rest"] }) {
  const [g, setG] = useState(25);
  const low = 130 - 0.3 * g;
  const of = walkThrough([100, 109, 107, 130, 130 - (130 - low) * 0.6, 130 - (130 - low) * 0.4, low], 5, 11);
  const rest = g < 50;
  return (
    <figure className="givenback side">
      <Verdict big={rest ? w.yes : w.no} ink={rest ? "gold" : "down"}>
        {rest ? w.yesSay : w.noSay}
      </Verdict>
      <Plot
        of={of}
        y={scaleY(97, 133, 320)}
        alt={w.alt}
        back={({ y }) => (
          <>
            <rect x={330} width={290} y={y(130)} height={y(115) - y(130)} fill="var(--gold)" fillOpacity={0.13} />
            <Rule d={`M330 ${y(115)}H620`} dashed />
          </>
        )}
      />
      <Pull name={w.hand} show={`${g}%`} say={`${g}%. ${rest ? w.yes : w.no}`} min={10} max={80} step={5} value={g} on={setG} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const LOWS = walkThrough([97, 90, 98, 90.2, 97.5], 5, 23);
const BEFORE = [walkThrough([124, 116, 119, 107, 110, 97], 5, 4), walkThrough([97, 91, 98, 90.5, 97.5, 97], 5, 4)];
export function WhatBefore({ w }: { w: NamesWords["turn"] }) {
  const [k, setK] = useState(0);
  const of = [...BEFORE[k], ...LOWS];
  return (
    <figure className="whatbefore side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k ? undefined : "gold"}>
        {w.says[k]}
      </Verdict>
      <Plot
        of={of}
        y={scaleY(87, 126, 320)}
        alt={w.alt}
        back={({ x }) => <rect x={x(24.6)} width={620 - x(24.6)} y={0} height={320} fill="#8b90a5" fillOpacity={0.1} />}
        front={({ x, y }) => (
          <>
            <Dot x={x(29)} y={y(90)} ink="var(--gold)" />
            <Dot x={x(39)} y={y(90.2)} ink="var(--gold)" />
          </>
        )}
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** `lines` are two points each: [candle, price]. `out` is the first close outside. */
export function Squeezed({ w, candles, lines, out }: { w: NamesWords["squeeze"]; candles: Ohlc[]; lines: [number, number][][]; out: number }) {
  const from = out - 6;
  const [n, setN] = useState(from);
  const free = n >= out;
  return (
    <figure className="squeezed side">
      <Verdict big={free ? w.out : w.inside} ink={free ? "gold" : undefined}>
        {free ? w.outSay : w.insideSay}
      </Verdict>
      <Plot
        of={candles}
        n={n + 1}
        alt={w.alt}
        front={({ x, y }) => (
          <>
            {lines.map(([[a, p], [b, q]]) => (
              <Rule key={a} d={`M${x(a)} ${y(p)}L${x(out + 2)} ${y(p + ((q - p) / (b - a)) * (out + 2 - a))}`} />
            ))}
            {free && <Dot x={x(out)} y={y(candles[out].close)} />}
          </>
        )}
      />
      <Pull name={w.hand} say={free ? w.out : w.inside} min={from} max={candles.length - 1} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function PlanIt({ w }: { w: NamesWords["plan"] }) {
  const [k, setK] = useState(0);
  const { stops, entry, target, k: scale } = w.prices;
  const of = walkThrough([104, 90, 100, 90.3, 101].map((p) => p * scale), 5, 23);
  const y = scaleY(86 * scale, 112 * scale, 320);
  const rows: [string, number, string][] = [["gold", target, "var(--gold)"], ["", entry, "#f6f1e8"], ["down", stops[k], "var(--down)"]];
  return (
    <figure className="planit side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.risk, sum: inr(entry - stops[k]), ink: "down" }, { name: w.win, sum: inr(target - entry), ink: "up" }]} />
        <p className="road-say">{w.says[k]}</p>
      </div>
      <div className="lined num">
        <Plot of={of} slots={32} y={y} alt={w.alt} front={(at) => rows.map(([, p, ink]) => <Rule key={p} d={`M${at.x(19)} ${at.y(p)}H620`} ink={ink} />)} />
        {rows.map(([ink, p], i) => (
          <span key={ink} data-ink={ink} className="above" style={{ top: `${(y(p) / 320) * 100}%`, right: 0 }}>
            {w.names[i]} ₹{p}
          </span>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export type Score = { name: string; cases: number; worked: number; chance: number; average: number; few: boolean };
/** All 45 patterns, from the best average to the worst. */
export function All45({ w, of }: { w: NamesWords["score"]; of: Score[] }) {
  const [k, setK] = useState(0);
  const s = of[k];
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const average = `${s.average < 0 ? "−" : "+"}${Math.abs(s.average * 100).toFixed(2)}%`;
  const step = 620 / of.length;
  return (
    <figure className="all45 side">
      <Verdict big={s.name} ink={s.average < 0 ? "down" : "gold"}>
        {w.after}: <span className="num">{average}</span>
      </Verdict>
      <p className="scored num">
        {w.worked}: <b>{fill(w.of, { a: Math.round(s.worked * s.cases), n: s.cases })}</b> ({pct(s.worked)}). {w.random}: <b>{pct(s.chance)}</b>. {s.few && w.few}
      </p>
      <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
        {of.map((r, i) => {
          const tall = Math.abs(r.average) * 4800;
          return <rect key={r.name} x={i * step + 1.5} width={step - 3} y={r.average > 0 ? 125 - tall : 125} height={Math.max(tall, 1.5)} fill={r.average > 0 ? "var(--gold)" : "var(--down)"} fillOpacity={i === k ? 1 : 0.38} />;
        })}
        <path d="M0 125H620" stroke="#f6f1e8" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <Pull name={w.hand} show={`${k + 1} / ${of.length}`} say={`${s.name}. ${average}`} min={0} max={of.length - 1} step={1} value={k} on={setK} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
