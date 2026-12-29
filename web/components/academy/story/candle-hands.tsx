"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import type { CandleWords } from "@/lib/ui/stories/candle";
import { Bars, lineOf, scaleY } from "./bars";
import { End, Pull, Sums } from "./hands";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const [OPEN, HIGH, LOW, CLOSE] = [64_143, 64_540, 61_384, 64_363];
const y = scaleY(61_050, 64_900, 340);

/** Example ways through the four real prices, 48 steps of five minutes. Each touches high and low exactly once. */
const way = (stops: [number, number][], seed: number) =>
  Array.from({ length: 49 }, (_, i) => {
    const k = stops.findIndex(([at], j) => at <= i && (j === stops.length - 1 || stops[j + 1][0] > i));
    const [at, p] = stops[k];
    if (at === i || k === stops.length - 1) return p;
    const [to, q] = stops[k + 1];
    const noise = Math.sin(i * 2.7 + seed) * 210 + Math.sin(i * 1.13 + seed * 3) * 120;
    return Math.min(HIGH - 20, Math.max(LOW + 25, p + ((q - p) * (i - at)) / (to - at) + noise));
  });
const DOWN = way([[0, OPEN], [6, 63_900], [21, LOW], [40, HIGH], [48, CLOSE]], 1);
const UP = way([[0, OPEN], [7, HIGH], [30, LOW], [48, CLOSE]], 4);
const shape = (seen: number[]): Ohlc => ({ open: seen[0], high: Math.max(...seen), low: Math.min(...seen), close: seen[seen.length - 1] });

/** The hours before, also an example. */
const EARLIER = Array.from({ length: 15 }, (_, i) => (i === 14 ? OPEN : 64_560 - i * 22 + Math.sin(i * 2.3) * 190));
const X0 = 122;
const xOf = (i: number) => X0 + i * 6.4;

/** Left the price through time, right the one candle that remains of it. */
function Both({ path, n, alt }: { path: number[]; n: number; alt: string }) {
  const seen = path.slice(0, n + 1);
  const c = shape(seen);
  const now = y(c.close);
  return (
    <svg viewBox="0 0 620 340" role="img" aria-label={alt} className="both">
      <path d={`M0 ${y(OPEN)}H620`} stroke="#fff" strokeOpacity={0.3} strokeDasharray="3 7" />
      <path d={lineOf(EARLIER.map(y), (i) => 2 + i * (120 / 14))} fill="none" stroke="#f6f1e8" strokeOpacity={0.35} strokeWidth={2.5} />
      <path d={lineOf(seen.map(y), xOf)} fill="none" stroke="#f6f1e8" strokeWidth={3.5} strokeLinejoin="round" />
      <circle cx={xOf(n)} cy={now} r={7} fill="var(--gold)" />
      <path d={`M${xOf(n)} ${now}H505`} stroke="var(--gold)" strokeOpacity={0.6} strokeDasharray="2 6" />
      <Bars of={[c]} x={() => 545} y={y} w={62} wick={5} />
    </svg>
  );
}

/** The opening: a real morning, pulled by hand. */
export function FourHours({ w, name }: { w: CandleWords["day"]; name: string }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const seen = DOWN.slice(0, n + 1);
  return (
    <section className="open hours" id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="hours-mid shell">
        <Sums rows={[{ name: w.price, sum: usd(DOWN[n]), ink: DOWN[n] < OPEN ? "down" : "up" }, { name: w.fell, sum: usd(Math.min(...seen)) }]} />
        <Both path={DOWN} n={n} alt={w.alt} />
      </div>
      <div className="open-hand shell">
        <div className="needs-hand">
          <Pull
            name={w.hand}
            say={usd(DOWN[n])}
            max={48}
            step={1}
            value={n}
            on={(v) => {
              setN(v);
              if (v === 48) setDone(true);
            }}
          />
        </div>
        {done && (
          <a href="#what" className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

export function Build({ w }: { w: CandleWords["build"] }) {
  const [n, setN] = useState(0);
  const prices = [OPEN, CLOSE, HIGH, LOW];
  const [top, bottom] = [y(CLOSE), y(OPEN)];
  // Three of the four prices lie close together, so their names stand apart.
  const names = [96, 62, 28, y(LOW) + 7];
  return (
    <figure className="build side">
      <svg viewBox="0 0 620 340" role="img" aria-label={w.alt} className="both">
        {n >= 3 && <path d={`M140 ${top}V${y(HIGH)}`} stroke="var(--up)" strokeWidth={9} />}
        {n >= 4 && <path d={`M140 ${bottom}V${y(LOW)}`} stroke="var(--up)" strokeWidth={9} />}
        {n >= 2 && <rect x={70} y={top} width={140} height={bottom - top} fill="var(--up)" />}
        {prices.map((p, i) => i < n && (
          <g key={p}>
            <path d={`M56 ${y(p)}H262L306 ${names[i] - 8}H330`} fill="none" stroke={i === n - 1 ? "var(--gold)" : "#fff"} strokeOpacity={i === n - 1 ? 1 : 0.4} strokeWidth={2} />
            <text x={344} y={names[i]} fill={i === n - 1 ? "var(--gold)" : "#f6f1e8"}>
              {w.steps[i][0]} {w.steps[i][1]}
            </text>
          </g>
        ))}
      </svg>
      <div className="build-say" aria-live="polite">
        <b>{n ? `${w.steps[n - 1][0]}: ${w.steps[n - 1][1]}` : w.start}</b>
        <span>{n ? w.steps[n - 1][2] : ""}</span>
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 4 ? 0 : n + 1)}>
        {n === 4 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Order({ w }: { w: CandleWords["order"] }) {
  const [up, setUp] = useState(0);
  return (
    <figure className="order side">
      <Both path={up ? UP : DOWN} n={48} alt={w.alt} />
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={up === i} onClick={() => setUp(i)}>
            {p}
          </button>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Real candles of six days. Every green one stays lit. */
export function Fall({ w, days }: { w: CandleWords["fall"]; days: Ohlc[] }) {
  const [n, setN] = useState(6);
  const seen = days.slice(0, n);
  const green = seen.filter((c) => c.close > c.open).length;
  const move = Math.round((seen[n - 1].close / days[0].open - 1) * 100);
  const fy = scaleY(58_800, 74_500, 320);
  const x = (i: number) => 14 + i * 19.8;
  return (
    <figure className="falling">
      <div aria-live="polite">
        <Sums rows={[{ name: w.green, sum: green, ink: "up" }, { name: w.move, sum: `${move < 0 ? "−" : ""}${Math.abs(move)}%`, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        {seen.map((c, i) => c.close > c.open && <rect key={i} x={x(i) - 9.9} width={19.8} height={320} fill="var(--up)" fillOpacity={0.14} />)}
        <Bars of={seen} x={x} y={fy} w={12} wick={2} />
      </svg>
      <Pull name={w.hand} say={`${w.green}: ${green}. ${w.move}: ${move}%`} min={6} max={days.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const LOOKS: Ohlc[] = [
  { open: 100, high: 100.8, low: 99.7, close: 100.5 },
  { open: 100, high: 103.4, low: 99.4, close: 103 },
  { open: 100, high: 104.6, low: 99.4, close: 102.2 },
  { open: 100, high: 104.6, low: 97.6, close: 98.2 },
];
export function FourLooks({ w }: { w: CandleWords["live"] }) {
  const [n, setN] = useState(1);
  const ly = scaleY(97, 105.2, 240);
  return (
    <figure className="looks">
      <ol aria-label={w.alt} aria-live="polite">
        {LOOKS.map((c, i) => (
          <li key={i} data-on={i < n}>
            <svg viewBox="0 0 120 240" aria-hidden>
              <path d={`M0 ${ly(100)}H120`} stroke="#fff" strokeOpacity={0.35} strokeDasharray="4 6" />
              {i < n && <Bars of={[c]} x={() => 60} y={ly} w={46} wick={5} />}
            </svg>
            <b className="num">{w.looks[i]}</b>
            <span>{i < n ? w.says[i] : "?"}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 4 ? 1 : n + 1)}>
        {n === 4 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** The day after, with the real candles. */
export function After({ w, before, next }: { w: CandleWords["after"]; before: Ohlc[]; next: Ohlc[] }) {
  const [n, setN] = useState(0);
  const all = [...before, ...next.slice(0, n)];
  const ay = scaleY(58_800, 68_000, 300);
  const step = 610 / (before.length + next.length);
  const x = (i: number) => 14 + i * step;
  const low = before[before.length - 1].low;
  return (
    <figure className="after">
      <svg viewBox="0 0 620 300" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <rect x={x(before.length - 1) - step / 2} width={step} height={300} fill="var(--gold)" fillOpacity={0.16} />
        <path d={`M${x(before.length - 1)} ${ay(low)}H620`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" vectorEffect="non-scaling-stroke" />
        <Bars of={all} x={x} y={ay} w={step * 0.6} wick={2} />
      </svg>
      <p className="after-low num">
        {w.low}: <b>{usd(low)}</b>
      </p>
      <Pull name={w.hand} show={`${n * 4} h`} say={`${n * 4} h`} max={next.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
