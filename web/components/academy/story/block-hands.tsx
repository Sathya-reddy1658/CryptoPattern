"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import type { BlockWords } from "@/lib/ui/stories/block";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

/** Quiet candles, a peak at 103, the red candle from 97 to 94, and the push to 112. The red one stands at 15. */
const RED = 15;
const START = [...walkThrough([98, 103, 97.5, 100, 96.6], 4, 6).slice(0, 15), { open: 96.8, close: 94.4, high: 97, low: 94 }];
const PUSH: Ohlc[] = [
  { open: 94.4, close: 99.2, high: 99.8, low: 94.2 },
  { open: 99.2, close: 104.6, high: 105, low: 98.9 },
  { open: 104.6, close: 109, high: 109.6, low: 104 },
  { open: 109, close: 111.4, high: 112, low: 108.4 },
];
const ROCKET = [...START, ...PUSH, ...walkThrough([111.4, 110, 114, 112.6, 118], 3, 9)];
const box = (at: { x: (i: number) => number; y: (p: number) => number }, wide = 620) => <rect x={at.x(RED) - 9} width={wide - at.x(RED) + 9} y={at.y(97)} height={at.y(94) - at.y(97)} fill="var(--gold)" fillOpacity={0.2} stroke="var(--gold)" strokeWidth={2} vectorEffect="non-scaling-stroke" />;

export function GoBack({ w, name }: { w: BlockWords["open"]; name: string }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const at = ROCKET.length - 1 - n;
  const all = ROCKET.length - 1 - RED;
  return (
    <Cold
      look="goback"
      name={name}
      done={done}
      w={w}
      art={
        <Plot
          of={ROCKET}
          alt={w.alt}
          back={(p) => (
            <>
              {!done && <rect x={p.x(at) - 12} width={24} height={320} fill="var(--gold)" fillOpacity={0.2} />}
              {done && box(p)}
            </>
          )}
        />
      }
    >
      <Pull
        name={w.hand}
        say={`${n} / ${all}`}
        min={0}
        max={all}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === all) setDone(true);
        }}
      />
    </Cold>
  );
}

const CLICK = walkThrough([97, 95.5, 97, 96, 118, 111, 114], 4, 3);
const PIECES = walkThrough([97, 95, 96, 94.4, 95.6, 104, 113], 4, 3);
export function BigBuyer({ w, k }: { w: BlockWords["idea"]; k: number }) {
  const [way, setWay] = useState(0);
  return (
    <figure className="bigbuyer side">
      <Picks name={w.set} of={w.picks} at={way} on={setWay} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.paid, sum: `₹${(way ? 95 : 107) * k}`, ink: way ? "gold" : "down" }]} />
        <p className="road-say">{w.says[way]}</p>
      </div>
      <Plot
        of={way ? PIECES : CLICK}
        y={scaleY(92, 120, 320)}
        alt={w.alt}
        front={({ x, y }) => (way ? [2, 4, 6, 9, 11, 13, 15] : [12, 13, 14, 15]).map((i) => <Dot key={i} x={x(i)} y={y((way ? PIECES : CLICK)[i].close)} ink="var(--gold)" />)}
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function FourSteps({ w }: { w: BlockWords["steps"] }) {
  const [n, setN] = useState(0);
  const last = w.of.length - 1;
  return (
    <figure className="foursteps side">
      <Verdict big={`${n + 1}. ${w.of[n][0]}`} ink="gold">
        {w.of[n][1]}
      </Verdict>
      <Plot
        of={ROCKET.slice(0, 24)}
        alt={w.alt}
        back={(at) => (
          <>
            {n === 0 && <rect x={at.x(RED + 0.5)} width={at.x(RED + 4.5) - at.x(RED + 0.5)} height={320} fill="var(--up)" fillOpacity={0.14} />}
            {n === 2 && <rect x={at.x(RED - 0.5)} width={at.x(1) - at.x(0)} height={320} fill="var(--gold)" fillOpacity={0.24} />}
            {n === 3 && box(at)}
          </>
        )}
        front={(at) => n === 1 && (
          <>
            <Rule d={`M${at.x(3)} ${at.y(103.4)}H620`} />
            <Dot x={at.x(17)} y={at.y(104.6)} />
          </>
        )}
      />
      <button type="button" className="hold needs-hand" onClick={() => setN(n === last ? 0 : n + 1)}>
        {n === last ? w.again : w.hand}
      </button>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function WeakList({ w }: { w: BlockWords["weak"] }) {
  const [weak, setWeak] = useState([false, false, false, false]);
  const n = weak.filter(Boolean).length;
  return (
    <figure className="weaklist">
      <Verdict big={w.big[n]} ink={n > 2 ? "down" : n ? undefined : "gold"}>
        {w.says[n]}
      </Verdict>
      <div className="switches" role="group" aria-label={w.set}>
        {w.of.map((pair, i) => (
          <button key={pair[0]} type="button" data-weak={weak[i]} onClick={() => setWeak(weak.map((v, k) => (k === i ? !v : v)))}>
            {pair[weak[i] ? 1 : 0]}
          </button>
        ))}
      </div>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const FALL = walkThrough([111.4, 107, 109, 103, 104.6, 97.2], 2, 4);
const COMES = [
  [{ open: 97.2, close: 96, high: 97.6, low: 95.2 }, { open: 96, close: 97.8, high: 98.2, low: 95.8 }, { open: 97.8, close: 99.8, high: 100.2, low: 97.4 }, { open: 99.8, close: 101.6, high: 102, low: 99.4 }],
  [{ open: 97.2, close: 95.6, high: 97.6, low: 95 }, { open: 95.6, close: 96.4, high: 96.9, low: 94.9 }, { open: 96.4, close: 94.8, high: 96.6, low: 94.4 }, { open: 94.8, close: 92.4, high: 95, low: 92 }],
];
export function ComesBack({ w, p, k }: { w: BlockWords["back"]; p: BlockWords["p"]; k: number }) {
  const [way, setWay] = useState(0);
  const [n, setN] = useState(0);
  const of = [...START.slice(8), ...PUSH, ...FALL, ...COMES[way]];
  const from = of.length - 10;
  const enter = of.length - 4;
  const now = from + n;
  const state = now < enter ? 0 : now < of.length - 1 ? 1 : 2 + way;
  const y = scaleY(91, 113, 320);
  const made = state === 0 ? 0 : state === 1 ? (of[now].close - 97) * k : state === 2 ? p.target - p.high : p.stop - p.high;
  return (
    <figure className="comesback side">
      <Picks name={w.set} of={w.picks} at={way} on={setWay} />
      <Verdict big={[w.wait, w.in, w.won, w.lost][state]} ink={state === 3 ? "down" : state ? "gold" : undefined}>
        {state === 3 ? w.lostSay : state === 0 ? w.waitSay : <span className="num">{w.per}: {Math.abs(made) < 1 ? "₹0" : signed(made)}</span>}
      </Verdict>
      <div className="lined num">
        <Plot
          of={of}
          n={now + 1}
          y={y}
          alt={w.alt}
          back={(at) => <rect x={at.x(7) - 9} width={620} y={at.y(97)} height={at.y(94) - at.y(97)} fill="var(--gold)" fillOpacity={0.2} />}
          front={(at) => (
            <>
              <Rule d={`M${at.x(12)} ${at.y(101)}H620`} ink="var(--up)" dashed />
              <Rule d={`M${at.x(12)} ${at.y(97)}H620`} ink="#f6f1e8" dashed={!state} />
              <Rule d={`M${at.x(12)} ${at.y(93)}H620`} ink="var(--down)" dashed />
            </>
          )}
        />
        {[[p.target, 101, "up", w.names[2]], [p.stop, 93, "down", w.names[1]]].map(([price, h, ink, t]) => (
          <span key={t} data-ink={ink} className={ink === "up" ? "above" : ""} style={{ top: `${(y(h as number) / 320) * 100}%`, left: 0 }}>
            {t} {inr(price as number)}
          </span>
        ))}
      </div>
      <Pull name={w.hand} say={[w.wait, w.in, w.won, w.lost][state]} min={0} max={9} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
