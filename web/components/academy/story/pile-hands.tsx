"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { PileWords } from "@/lib/ui/stories/pile";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, Sums } from "./hands";

type P = PileWords["p"];
/** A rise, an old low, a purchase, then a dip under the low and a flight. Heights count in ordinary candles from the low. */
const drawn = (p: P, path: number[], seed = 8, perLeg = 4) => walkThrough(path.map((h) => p.low + h * p.atr), perLeg, seed);
const deepest = (of: Ohlc[], p: P, at: number) => of.map((c, i) => (i === at ? { ...c, low: p.dip } : { ...c, low: Math.max(c.low, p.low + p.atr * 0.12) }));
const DIP = 23;
const trip = (p: P) => deepest(drawn(p, [2.6, 0.15, 2, 1, (p.buy - p.low) / p.atr, 0.9, 0.35, 2.4, 2, 4.8]), p, DIP);

export function YourStop({ w, p, name }: { w: PileWords["open"]; p: P; name: string }) {
  const [stop, setStop] = useState(p.low - 1);
  const [done, setDone] = useState(false);
  const of = trip(p);
  const y = scaleY(p.low - 1.4 * p.atr, p.low + 5.1 * p.atr, 320);
  return (
    <Cold
      look="yourstop"
      name={name}
      done={done}
      w={{ ...w, later: fill(stop >= p.dip ? w.hit : w.held, { s: stop }) }}
      art={
        <Plot
          of={of}
          n={done ? of.length : 16}
          y={y}
          alt={w.alt}
          front={(at) => (
            <>
              <Rule d={`M0 ${at.y(p.low)}H620`} ink="#8b90a5" dashed />
              <Rule d={`M${at.x(15)} ${at.y(stop)}H620`} ink="var(--down)" />
            </>
          )}
        />
      }
    >
      <Pull name={w.hand} show={inr(stop)} say={inr(stop)} min={Math.round(p.low - 1.2 * p.atr)} max={p.low} step={1} value={stop} on={setStop} />
      <button type="button" className="hold" onClick={() => setDone(true)}>
        {w.go1}
      </button>
    </Cold>
  );
}

export function ManySellers({ w }: { w: PileWords["mean"] }) {
  const [k, setK] = useState(0);
  const n = k ? 1000 : 240;
  return (
    <figure className="sellers side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.found, sum: `${n.toLocaleString("en-IN")}${k ? "+" : ""}`, ink: k ? "gold" : undefined }]} />
        <p className="road-say">{w.says[k]}</p>
      </div>
      <svg viewBox="0 0 400 200" role="img" aria-label={w.alt}>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={(i % 20) * 20 + 2} y={Math.floor(i / 20) * 40 + 3} width={16} height={34} fill={i < n / 10 ? "var(--gold)" : "none"} fillOpacity={0.75} stroke={i < n / 10 ? "var(--gold)" : "#3a4056"} />
        ))}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function FourPiles({ w, p }: { w: PileWords["where"]; p: P }) {
  const [k, setK] = useState<number>();
  const of = drawn(p, [1.6, 2.6, 1.3, 2.9, 0.05, 1.5, 0.05, 1.9, 1.2, 2], 5, 5);
  const y = scaleY(p.low - 0.9 * p.atr, p.low + 3.9 * p.atr, 320);
  // [from candle, to candle, price of the edge, below or above, how many marks]
  const piles: [number, number, number, 1 | -1, number][] = [
    [6, 13, p.low + 1.12 * p.atr, -1, 3],
    [11, 18, p.low + 3.05 * p.atr, 1, 3],
    [17, 32, p.low - 0.08 * p.atr, -1, 5],
    [33, 44, p.round, -1, 4],
  ];
  return (
    <figure className="fourpiles side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <Plot
        of={of}
        y={y}
        alt={w.alt}
        front={(at) =>
          piles.map(([a, b, price, side, n], i) => (
            <g key={i} opacity={k === undefined ? 0.35 : k === i ? 1 : 0.15}>
              {Array.from({ length: n }, (_, row) => (
                <Rule key={row} d={`M${at.x(a)} ${at.y(price) - side * (row + 1) * 8}H${at.x(b)}`} ink={row ? "var(--down)" : "var(--gold)"} dashed={row > 0} />
              ))}
            </g>
          ))
        }
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function ThreeSteps({ w, p }: { w: PileWords["sweep"]; p: P }) {
  const [n, setN] = useState(0);
  const before = drawn(p, [2.4, 1.4, 2, 0.05, 1.6, 1, 0.5], 5, 3).map((c) => ({ ...c, low: Math.max(c.low, p.low) }));
  const open = p.low + p.atr * 0.5;
  const close = n > 1 ? p.entry : n ? p.dip + p.atr * 0.08 : open;
  const y = scaleY(p.low - 1.1 * p.atr, p.low + 2.6 * p.atr, 300);
  return (
    <figure className="threesteps side">
      <Verdict big={w.steps[n][0]} ink={n === 1 ? "down" : n ? "gold" : undefined}>
        {w.steps[n][1]}
      </Verdict>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        <path d={`M0 ${y(p.low)}H400`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
        <Bars of={before} x={(i) => 8 + i * 10.4} y={y} w={7} wick={1.4} />
        {n > 0 && <Bars of={[{ open, close, high: open + p.atr * 0.06, low: p.dip }]} x={() => 345} y={y} w={34} wick={4} />}
        {n === 0 && [1, 2, 3, 4].map((r) => <path key={r} d={`M150 ${y(p.low) + r * 11}H390`} stroke="var(--down)" strokeWidth={2} strokeDasharray="9 5" />)}
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 2 ? 0 : n + 1)}>
        {n === 2 ? w.again : w.hand}
      </button>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// Heights against the old low, every 15 minutes. The last three steps differ.
const INSIDE = [6, 5, 3, 3.5, 1, -1, -3.5, -2.5, -5, -4, -2.2, -3.2, -1, -1.8];
const LAST = [[-0.6, 1.2, 2.4], [-2.4, -3.4, -4.2]];
export function OpenCandle({ w }: { w: PileWords["wait"] }) {
  const [k, setK] = useState(0);
  const [n, setN] = useState(8);
  const path = [...INSIDE, ...LAST[k]];
  const done = n === 16;
  const now = path.slice(0, n + 1);
  const y = scaleY(-7, 8, 300);
  const time = `${Math.floor(n / 4)}:${String((n % 4) * 15).padStart(2, "0")}`;
  return (
    <figure className="opencandle side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={done ? w.done[k] : w.open} ink={done ? (k ? "down" : "gold") : undefined}>
        {done ? w.doneSay[k] : w.openSay}
      </Verdict>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        <path d={`M0 ${y(0)}H400`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
        <polyline points={now.map((h, i) => `${8 + i * 17},${y(h)}`).join(" ")} fill="none" stroke="#a9adbd" strokeWidth={2.5} />
        <Bars of={[{ open: 6, close: now[n], high: 6.4, low: Math.min(...now) - 0.2 }]} x={() => 345} y={y} w={44} wick={4} />
      </svg>
      <Pull name={w.hand} show={`${time} / 4:00`} say={`${time}. ${done ? w.done[k] : w.open}`} min={0} max={16} step={1} value={n} on={setN} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function MoveStop({ w, p }: { w: PileWords["move"]; p: P }) {
  const [m, setM] = useState(0.1);
  const of = trip(p);
  const stop = p.low - m * p.atr;
  const size = p.lose / ((p.buy - stop) / p.buy + 0.003);
  const hit = stop >= p.dip;
  const y = scaleY(p.low - 1.8 * p.atr, p.low + 5.1 * p.atr, 320);
  return (
    <figure className="movestop side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.stop, sum: `₹${stop.toFixed(1).replace(".0", "")}`, ink: "down" }, { name: w.size, sum: inr(size), ink: "gold" }]} />
        <p className="road-say">{hit ? w.hit : w.held}</p>
      </div>
      <Plot
        of={of}
        y={y}
        alt={w.alt}
        front={(at) => (
          <>
            <Rule d={`M0 ${at.y(p.low)}H620`} ink="#8b90a5" dashed />
            <Rule d={`M${at.x(15)} ${at.y(stop)}H${hit ? at.x(DIP) : 620}`} ink="var(--down)" />
          </>
        )}
      />
      <Pull name={w.hand} show={String(m)} say={`${m}. ${hit ? w.hit : w.held}`} min={0.1} max={1.5} step={0.1} value={m} on={setM} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}
