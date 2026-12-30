"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { CalmWords } from "@/lib/ui/stories/calm";
import { averageOf, Dot, fit, lineOf, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { DAYS, lateBy, lowOf, SIDES, turnOf } from "./calm-data";
import { End, inr, Pull, Sums } from "./hands";
import { useHold } from "./use-hold";

const FROM = 32;
const TURN = turnOf(30);
const LINE = averageOf(DAYS, 30);
/** The opening: hold until the slow line turns. */
export function WaitForIt({ w, name }: { w: CalmWords["open"]; name: string }) {
  const [n, setN] = useState(FROM);
  const [done, setDone] = useState(false);
  const { hold } = useHold({ ms: 3600, onFrame: (p) => setN(Math.round(FROM + p * (TURN + 2 - FROM))), onDone: () => setDone(true) });
  const rise = Math.round((DAYS[TURN + 1].close / DAYS[lowOf()].close - 1) * 100);
  return (
    <Cold
      look="wait-line"
      name={name}
      done={done}
      w={{ ...w, later: fill(w.later, { n: lateBy(30), p: rise }) }}
      art={
        <Plot
          of={DAYS}
          n={n}
          slots={TURN + 4}
          y={fit(DAYS.slice(0, TURN + 2), 320)}
          alt={w.alt}
          front={({ x, y }) => (
            <>
              <Rule d={lineOf(LINE.slice(0, Math.max(1, n - 29)).map(y), (i) => x(i + 29))} />
              {done && <Dot x={x(lowOf())} y={y(DAYS[lowOf()].low) + 12} />}
              {done && <Dot x={x(TURN)} y={y(LINE[TURN - 29])} ink="var(--gold)" />}
            </>
          )}
        />
      }
    >
      <button {...hold} className="hold">
        {w.hand}
      </button>
    </Cold>
  );
}

const CLOSES = [100, 102, 104, 103, 106];
export function OneSum({ w }: { w: CalmWords["sum"] }) {
  const [next, setNext] = useState<number>();
  const new1 = next ?? 106;
  const average = next === undefined ? 103 : (415 + new1) / 5;
  const ema = next === undefined ? 103 : 103 + (new1 - 103) / 3;
  const show = (v: number) => v.toFixed(1).replace(".0", "");
  const y = scaleY(92, 122, 300);
  return (
    <figure className="onesum side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.name, sum: show(average), ink: "gold" }, { name: w.ema, sum: show(ema) }]} />
      </div>
      <svg viewBox="0 0 480 300" role="img" aria-label={w.alt}>
        {[...CLOSES, ...(next === undefined ? [] : [new1])].map((c, i) => {
          const gone = i === 0 && next !== undefined;
          return (
            <g key={i} opacity={gone ? 0.35 : 1}>
              <rect x={i * 80 + 8} y={y(c)} width={64} height={288 - y(c)} fill={i === 5 ? "var(--gold)" : "#59607a"} />
              <text x={i * 80 + 40} y={y(c) + 27} textAnchor="middle" fill={i === 5 ? "#0b0c12" : "#f6f1e8"}>
                {c}
              </text>
              {gone && (
                <text x={40} y={276} textAnchor="middle" fill="#f6f1e8">
                  {w.out}
                </text>
              )}
            </g>
          );
        })}
        <path d={`M${next === undefined ? 8 : 88} ${y(average)}H${next === undefined ? 392 : 472}`} stroke="var(--gold)" strokeWidth={4} strokeDasharray="9 7" />
      </svg>
      <Pull name={w.hand} show={next === undefined ? "" : String(next)} say={`${new1}. ${w.name}: ${show(average)}`} min={94} max={120} step={1} value={new1} on={setNext} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function LateLine({ w }: { w: CalmWords["late"] }) {
  const [n, setN] = useState(5);
  const line = averageOf(DAYS, n);
  const above = line.map((v, i) => DAYS[i + n - 1].close > v);
  const crosses = above.filter((v, i) => i > 0 && v !== above[i - 1]).length;
  return (
    <figure className="lateline side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.fooled, sum: crosses, ink: crosses > 5 ? "down" : undefined }, { name: w.late, sum: lateBy(n), ink: lateBy(n) > 5 ? "down" : undefined }]} />
      </div>
      <Plot of={DAYS} alt={w.alt} wick={1.5} front={({ x, y }) => <Rule d={lineOf(line.map(y), (i) => x(i + n - 1))} />} />
      <Pull name={w.hand} show={String(n)} say={`${n}. ${w.fooled}: ${crosses}. ${w.late}: ${lateBy(n)}`} min={5} max={30} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const TEN = averageOf(SIDES, 10);
/** What the average of 10 says after candle `n`: its slope over three candles, and where the price stands. */
const reading = (n: number) => {
  const [now, before] = [TEN[n - 9], TEN[n - 12]];
  const slope = (now - before) / before;
  return { up: slope > 0.012, down: slope < -0.012, above: SIDES[n].close > now, far: ((SIDES[n].close - now) / now) * 100 };
};
const TenLine = ({ n, alt }: { n: number; alt: string }) => (
  <Plot
    of={SIDES}
    n={n + 1}
    alt={alt}
    front={({ x, y }) => (
      <>
        <Rule d={lineOf(TEN.slice(0, n - 8).map(y), (i) => x(i + 9))} />
        <Dot x={x(n)} y={y(SIDES[n].close)} />
      </>
    )}
  />
);
export function WhichSide({ w }: { w: CalmWords["use"] }) {
  const [n, setN] = useState(24);
  const r = reading(n);
  const side = r.up && r.above ? "up" : r.down && !r.above ? "down" : "none";
  const far = `${r.far < 0 ? "−" : "+"}${Math.abs(r.far).toFixed(1)}%`;
  return (
    <figure className="whichside side">
      <Verdict big={w.sides[side][0]} ink={side === "none" ? "gold" : side}>
        {w.sides[side][1]}
      </Verdict>
      <TenLine n={n} alt={w.alt} />
      <p className="far">
        {w.far}: <b className="num">{far}</b>
      </p>
      <Pull name={w.hand} say={`${w.sides[side][0]}. ${w.far}: ${far}`} min={12} max={SIDES.length - 1} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Crosses({ w, counts }: { w: CalmWords["cross"]; counts: [back: number, all: number][] }) {
  const [k, setK] = useState(0);
  const [n, setN] = useState(1);
  const [back, all] = counts[k];
  // The long line has only 64 crosses, so all of them are shown.
  const [show, lied] = all > 100 ? [100, Math.round((back / all) * 100)] : [all, back];
  return (
    <figure className="crosses side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <svg viewBox="0 0 500 200" role="img" aria-label={w.alt}>
        {Array.from({ length: show }, (_, i) => {
          const [cx, cy] = [(i % 20) * 25 + 12, Math.floor(i / 20) * 40 + 20];
          return i < lied ? <path key={i} d={`M${cx - 6} ${cy - 11}L${cx + 6} ${cy + 11}M${cx + 6} ${cy - 11}L${cx - 6} ${cy + 11}`} stroke="var(--down)" strokeWidth={4} /> : <path key={i} d={`M${cx} ${cy - 12}V${cy + 12}`} stroke="var(--up)" strokeWidth={6} />;
        })}
      </svg>
      <div aria-live="polite">
        <Sums rows={[{ name: w.back, sum: lied, ink: "down" }, { name: w.still, sum: show - lied, ink: "up" }]} />
      </div>
      <Pull name={w.trades} show={String(n)} say={`${n}. ${w.paid}: ${inr(n * 60)}`} min={1} max={10} step={1} value={n} on={setN} />
      <p className="far">
        {w.paid}: <b className="num" data-ink="down">{inr(n * 60)}</b>
      </p>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Filter({ w }: { w: CalmWords["filter"] }) {
  const [falls, setFalls] = useState(0);
  const [n, setN] = useState(24);
  const r = reading(n);
  const checks = falls ? [r.down, !r.above] : [r.up, r.above];
  const yes = checks.filter(Boolean).length;
  return (
    <figure className="filter side">
      <Picks name={w.set} of={w.picks} at={falls} on={setFalls} />
      <ul className="lamps">
        {[w.one, w.two].map((q, i) => (
          <li key={q} data-on={checks[i]}>
            {q} <b>{checks[i] ? w.yes : w.no}</b>
          </li>
        ))}
      </ul>
      <Verdict big={w.says[yes]} ink={yes === 2 ? "gold" : "down"} />
      <TenLine n={n} alt={w.alt} />
      <Pull name={w.hand} say={w.says[yes]} min={12} max={SIDES.length - 1} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
