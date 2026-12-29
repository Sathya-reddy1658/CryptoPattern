"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { ShapeWords } from "@/lib/ui/stories/shapes";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, scaleY } from "./bars";
import { End, inr, Pull, Sums } from "./hands";
import { takeFocus } from "./use-hold";

/** The candle of this lesson: small body, long line below. */
const IT: Ohlc = { open: 100, high: 100.9, low: 94.6, close: 100.7 };
const FELL = walkThrough([110.5, 107.8, 108.9, 105, 106.1, 102.2, 103.3, 100], 2, 5);
const ROSE = walkThrough([89.5, 92.2, 91.1, 95, 93.9, 97.8, 96.7, 100], 2, 5);

export function One({ w, name }: { w: ShapeWords["one"]; name: string }) {
  const [said, setSaid] = useState<number | null>(null);
  const y = scaleY(94.2, 101.4, 300);
  return (
    <section className="open lone" id="top" data-stage={said === null ? "wait" : "asked"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end[said ?? 0]}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <svg viewBox="0 0 200 300" role="img" aria-label={w.alt} className="lone-candle">
        <Bars of={[IT]} x={() => 100} y={y} w={92} wick={7} />
      </svg>
      <div className="open-hand shell">
        {said === null ? (
          <div className="duo needs-hand">
            {w.picks.map((p, i) => (
              <button key={p} type="button" onClick={() => setSaid(i)}>
                {p}
              </button>
            ))}
          </div>
        ) : (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** What stands left of the candle is chosen by the reader. The candle never moves. */
export function Twin({ w }: { w: ShapeWords["twin"] }) {
  const [side, setSide] = useState<number | null>(null);
  const y = scaleY(88.6, 111.4, 340);
  const before = side === 1 ? ROSE : FELL;
  return (
    <figure className="twin side">
      <svg viewBox="0 0 620 340" role="img" aria-label={w.alt}>
        {side !== null && <Bars of={before} x={(i) => 24 + i * 34} y={y} w={21} wick={3} />}
        <rect x={496} width={72} height={340} fill="var(--gold)" fillOpacity={0.13} />
        <Bars of={[IT]} x={() => 532} y={y} w={46} wick={6} />
      </svg>
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={side === i} onClick={() => setSide(i)}>
            {p}
          </button>
        ))}
      </div>
      <div className="named" aria-live="polite">
        <b>{side === null ? "?" : w.names[side]}</b>
        <span>{side === null ? "" : w.says[side]}</span>
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function July({ w, names, candles, at }: { w: ShapeWords["july"]; names: string[]; candles: Ohlc[]; at: [number, number] }) {
  const [n, setN] = useState(at[0] + 1);
  const low = Math.min(...candles.map((c) => c.low));
  const high = Math.max(...candles.map((c) => c.high));
  const y = scaleY(low - (high - low) * 0.05, high + (high - low) * 0.05, 320);
  const step = 612 / candles.length;
  const x = (i: number) => 8 + i * step;
  return (
    <figure className="july">
      <p className="next-set">{w.set}</p>
      <div className="july-chart">
        <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          {at.map((i) => n > i && <rect key={i} x={x(i) - 9} width={18} height={320} fill="var(--gold)" fillOpacity={0.2} />)}
          <Bars of={candles.slice(0, n)} x={x} y={y} w={step * 0.62} wick={1.4} />
        </svg>
        {at.map((i, k) => n > i && (
          <b key={i} style={k ? { right: `${100 - (x(i) / 620) * 100 - 2}%` } : { left: `${(x(i) / 620) * 100 + 3}%`, bottom: "0.4rem" }}>
            {names[k]}
          </b>
        ))}
      </div>
      <Pull name={w.hand} say={n > at[1] ? names[1] : names[0]} min={at[0] + 1} max={candles.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
}

const FOUR: Ohlc[] = [
  { open: 103.6, high: 105, low: 97, close: 104.8 },
  { open: 98.4, high: 105, low: 97, close: 97.2 },
  { open: 101, high: 104.4, low: 97.6, close: 101.15 },
  { open: 97.2, high: 104.8, low: 97.2, close: 104.8 },
];
export function Single({ w }: { w: ShapeWords["single"] }) {
  const [k, setK] = useState(0);
  const c = FOUR[k];
  const y = scaleY(96.4, 105.6, 320);
  const ink = c.close >= c.open ? "var(--up)" : "var(--down)";
  const [top, tall] = [y(Math.max(c.open, c.close)), Math.max(4, Math.abs(y(c.open) - y(c.close)))];
  return (
    <figure className="single side">
      <svg viewBox="0 0 400 320" role="img" aria-label={w.alt}>
        <rect x={197} width={6} height={1} fill={ink} className="morph" style={{ transform: `translateY(${y(c.high)}px) scaleY(${y(c.low) - y(c.high)})` }} />
        <rect x={150} width={100} height={1} fill={ink} className="morph" style={{ transform: `translateY(${top}px) scaleY(${tall})` }} />
      </svg>
      <div className="named" aria-live="polite">
        <b>{w.names[k]}</b>
        <span>{w.says[k]}</span>
      </div>
      <div className="picks" role="group" aria-label={w.set}>
        {w.names.map((n, i) => (
          <button key={n} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {n}
          </button>
        ))}
      </div>
      <End end={w.end} />
    </figure>
  );
}

export function Pair({ w }: { w: ShapeWords["two"] }) {
  const [v, setV] = useState(0);
  const first: Ohlc = { open: 104, high: 104.8, low: 99.4, close: 100.2 };
  const [open, close] = [101.4 - v * 2.4, 102.4 + v * 3.2];
  const second: Ohlc = { open, close, high: close + 0.5, low: open - 0.4 };
  const kind = open > first.close && close < first.open ? 0 : open < first.close && close > first.open ? 2 : 1;
  const y = scaleY(97.6, 107, 320);
  return (
    <figure className="pair side">
      <svg viewBox="0 0 400 320" role="img" aria-label={w.alt}>
        <path d={`M0 ${y(first.open)}H400M0 ${y(first.close)}H400`} stroke="#fff" strokeOpacity={0.4} strokeDasharray="5 6" />
        <Bars of={[first, second]} x={(i) => 125 + i * 150} y={y} w={90} wick={6} />
      </svg>
      <div className="named" aria-live="polite">
        <b>{w.names[kind]}</b>
        <span>{w.says[kind]}</span>
      </div>
      <Pull name={w.hand} say={w.names[kind]} value={v} on={setV} />
      <End end={w.end} />
    </figure>
  );
}

const STAR: Ohlc[] = [
  { open: 104.6, high: 105, low: 98.8, close: 99.4 },
  { open: 98.9, high: 100, low: 97.6, close: 98.6 },
  { open: 99, high: 104.6, low: 98.6, close: 104 },
];
const TOWARDS = walkThrough([118, 113.6, 114.8, 109, 110.2, 104.6], 2, 9);
export function Three({ w }: { w: ShapeWords["three"] }) {
  const [n, setN] = useState(0);
  const y = scaleY(95.6, 119.6, 320);
  return (
    <figure className="star side">
      <svg viewBox="0 0 620 320" role="img" aria-label={w.alt}>
        <g opacity={0.5}>
          <Bars of={TOWARDS} x={(i) => 24 + i * 34} y={y} w={20} wick={3} />
        </g>
        <Bars of={STAR.slice(0, n)} x={(i) => 400 + i * 74} y={y} w={48} wick={5} />
      </svg>
      <div className="named named-say" aria-live="polite">
        <span>{n ? w.says[n - 1] : ""}</span>
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 3 ? 0 : n + 1)}>
        {n === 3 ? w.again : w.hand}
      </button>
      <End end={w.end} />
    </figure>
  );
}

export function Check({ w }: { w: ShapeWords["check"] }) {
  const [sure, setSure] = useState([true, true, true, true]);
  const all = sure.every(Boolean);
  return (
    <figure className="check">
      <ul aria-label={w.alt}>
        {w.rows.map(([name, q], i) => (
          <li key={name}>
            <p>
              <b>{name}</b> {q}
            </p>
            <button type="button" aria-pressed={!sure[i]} data-sure={sure[i]} onClick={() => setSure(sure.map((s, k) => (k === i ? !s : s)))}>
              {sure[i] ? w.yes : w.no}
            </button>
          </li>
        ))}
      </ul>
      <p className="check-end" data-ok={all} aria-live="polite">
        {all ? w.go : w.stop}
      </p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const TO101 = [...walkThrough([120, 115, 116.6, 109, 111, 104, 105.6, 100.2], 2, 11), { open: 100.2, high: 101.4, low: 97, close: 101 }];
export function Worked({ w }: { w: ShapeWords["worked"] }) {
  const [stop, setStop] = useState(99);
  const y = scaleY(92, 122, 340);
  const loss = (10_000 * (101 - stop)) / 101;
  return (
    <figure className="worked side">
      <Sums rows={[{ name: w.loss, sum: inr(loss), note: w.cost, ink: "down" }]} />
      <svg viewBox="0 0 620 340" role="img" aria-label={w.alt}>
        <Bars of={TO101} x={(i) => 20 + i * 30} y={y} w={18} wick={3} />
        <rect x={452} y={y(101)} width={168} height={y(stop) - y(101)} fill="var(--down)" fillOpacity={0.3} />
        <path d={`M440 ${y(101)}H620`} stroke="#f6f1e8" strokeWidth={3} />
        <path d={`M440 ${y(stop)}H620`} stroke="var(--down)" strokeWidth={4} />
        <text x={620} y={y(101) - 12} textAnchor="end" fill="#f6f1e8">{w.in}</text>
        <text x={620} y={y(stop) + 30} textAnchor="end" fill="var(--down-text)">₹{stop.toFixed(2)}</text>
      </svg>
      <Pull name={w.hand} show={`₹${stop.toFixed(2)}`} say={`₹${stop.toFixed(2)}. ${w.loss} ${inr(loss)}`} min={94} max={100} step={0.5} value={194 - stop} on={(v) => setStop(194 - v)} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Test({ w, total, worked }: { w: ShapeWords["test"]; total: number; worked: [number, number] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="test side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Sums rows={[{ name: w.picks[k], sum: worked[k], note: fill(w.of, { n: total }), ink: k ? undefined : "gold" }]} />
      </div>
      <svg viewBox="0 0 518 240" role="img" aria-label={w.alt}>
        {Array.from({ length: total }, (_, i) => (
          <rect key={i} x={Math.floor(i / 6) * 14 + 4} y={(i % 6) * 40 + 3} width={6} height={32} fill={i < worked[k] ? (k ? "#f6f1e8" : "var(--gold)") : "#343848"} />
        ))}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
