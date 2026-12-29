"use client";

import { useEffect, useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";
import type { PlanWords } from "@/lib/ui/stories/plan";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

type Prices = PlanWords["prices"];
const COSTS = 30;
const show = (p: number) => `₹${p.toFixed(2).replace(".00", "")}`;
/** The same chart in the prices of each lesson. `path` counts in stop distances above the entry. */
const drawn = (p: Prices, path: number[], perLeg: number, seed: number) => walkThrough(path.map((r) => p.entry + r * (p.entry - p.stop)), perLeg, seed);

const TRIP = [0, 0.5, 0.2, 1.3, 0.9, 1.9, 1.2, 1.5, 0.4, 0.5, -0.7];
/** The opening: a coin that rises and comes back, and a button that waits for you. */
export function SellNow({ w, p, name }: { w: PlanWords["open"]; p: Prices; name: string }) {
  const candles = drawn(p, TRIP, 5, 8);
  const [n, setN] = useState(0);
  const [sold, setSold] = useState<number>();
  const over = n >= candles.length;
  const done = sold !== undefined || over;
  useEffect(() => {
    if (!n || done) return;
    const id = setTimeout(() => setN(motionAllowed() ? n + 1 : candles.length), 150);
    return () => clearTimeout(id);
  }, [n, done, candles.length]);
  const price = sold ?? (n ? candles[Math.min(n, candles.length) - 1].close : p.entry);
  const result = n ? (price - p.entry) * p.coins - COSTS : 0;
  const y = scaleY(p.entry - 1.2 * (p.entry - p.stop), p.entry + 2.3 * (p.entry - p.stop), 320);
  return (
    <Cold
      look="sellnow"
      name={name}
      done={done}
      w={{ ...w, later: sold === undefined ? w.held : fill(w.sold, { p: show(sold) }) }}
      art={
        <>
          <div className="sell-sum">
            <Sums rows={[{ name: w.now, sum: signed(result), ink: result < 0 ? "down" : result ? "up" : undefined }]} />
          </div>
          <Plot of={candles} n={done ? candles.length : n} y={y} alt={w.alt} front={(at) => (
            <>
              <Rule d={`M0 ${at.y(p.entry)}H620`} dashed />
              {sold !== undefined && <Dot x={at.x(n - 1)} y={at.y(sold)} />}
            </>
          )} />
        </>
      }
    >
      <button type="button" className="hold" onClick={() => (n ? setSold(candles[n - 1].close) : setN(1))}>
        {n ? w.sell : w.start}
      </button>
    </Cold>
  );
}

const lineAt = (y: (p: number) => number, p: number, ink: string, text: string) => (
  <span key={text} data-ink={ink} className="above" style={{ top: `${(y(p) / 320) * 100}%`, right: 0 }}>
    {text}
  </span>
);
const INK = ["down", "", "gold", "gold", "gold"];
const COLOR = ["var(--down)", "#f6f1e8", "var(--gold)", "var(--gold)", "var(--gold)"];
/** The highest and lowest price of the plan, with room for the words. */
const planScale = (p: Prices, below = 0.6) => scaleY(p.entry - (1 + below) * (p.entry - p.stop), p.entry + 4.1 * (p.entry - p.stop), 320);

export function InOrder({ w, p }: { w: PlanWords["order"]; p: Prices }) {
  const [n, setN] = useState(0);
  // The chart before the trade: it falls to just above the stop and turns.
  const before = drawn(p, [2.6, 1.2, 2, -0.1, 1.1, -0.6, 0], 5, 3);
  const y = planScale(p);
  const prices = [p.stop, p.entry, ...p.tp];
  return (
    <figure className="inorder side">
      <Verdict big={n ? w.steps[n - 1][0] : w.empty} ink={n ? (n === 1 ? "down" : n > 2 ? "gold" : undefined) : undefined}>
        {n > 0 && w.steps[n - 1][1]}
      </Verdict>
      <div className="lined num">
        <Plot of={before} slots={46} y={y} alt={w.alt} front={(at) => prices.slice(0, n).map((v, i) => <Rule key={v} d={`M${at.x(24)} ${at.y(v)}H620`} ink={COLOR[i]} />)} />
        {prices.slice(0, n).map((v, i) => lineAt(y, v, INK[i], `${w.names[i]} ${show(v)}`))}
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 5 ? 0 : n + 1)}>
        {n === 5 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function InParts({ w, p }: { w: PlanWords["parts"]; p: Prices }) {
  const raw = drawn(p, [0, 0.6, 0.2, 1.15, 0.5, 1.4, 1.2, 2.15, 1.5, 2.7, 2.4, 3.6], 4, 12);
  const [n, setN] = useState(1);
  const hits = p.tp.map((t) => raw.findIndex((c) => c.high >= t));
  const k = hits.filter((h) => h < n).length;
  const left = [100, 50, 25, 0][k];
  const booked = [0.5, 0.25, 0.25].slice(0, k).reduce((sum, part, i) => sum + part * p.coins * (p.tp[i] - p.entry), 0);
  const stop = [p.stop, p.entry, p.tp[0], p.tp[0]][k];
  const y = planScale(p);
  return (
    <figure className="inparts side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.open, sum: `${left}%` }, { name: w.booked, sum: inr(booked), ink: booked ? "up" : undefined }]} />
        <p className="part-say">{w.says[k]}</p>
      </div>
      <div className="left-bar" aria-hidden>
        <i style={{ transform: `scaleX(${left / 100})` }} />
      </div>
      <div className="lined num">
        <Plot
          of={raw}
          n={n}
          y={y}
          alt={w.alt}
          back={(at) => k < 3 && <Rule d={`M0 ${at.y(stop)}H620`} ink="var(--down)" />}
          front={(at) => (
            <>
              {p.tp.map((t, i) => (
                <Rule key={t} d={`M0 ${at.y(t)}H620`} dashed={i >= k} />
              ))}
              {hits.slice(0, k).map((h, i) => (
                <Dot key={h} x={at.x(h)} y={at.y(p.tp[i])} />
              ))}
            </>
          )}
        />
        {p.tp.map((t, i) => (
          <span key={t} data-ink="gold" className="above" style={{ top: `${(y(t) / 320) * 100}%`, left: 0 }}>
            TP{i + 1} {show(t)}
          </span>
        ))}
        {k < 3 && <span data-ink="down" style={{ top: `${(y(stop) / 320) * 100}%`, right: 0 }}>{w.stop} {show(stop)}</span>}
      </div>
      <Pull name={w.hand} say={w.says[k]} min={1} max={raw.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const PATHS = [
  [0, 0.7, 0.2, 0.5, -0.4, -0.1, -1.05],
  [0, 0.6, 0.3, 1.1, 0.6, 0.8, -0.05],
  [0, 0.7, 0.4, 1.4, 1.1, 2.1, 0.95],
  [0, 0.8, 0.5, 1.6, 1.3, 2.4, 3.55],
];
/** What each ending pays: the parts sold, and the price of each. */
const pays = (p: Prices, k: number) => [[[1, p.stop]], [[0.5, p.tp[0]], [0.5, p.entry]], [[0.5, p.tp[0]], [0.25, p.tp[1]], [0.25, p.tp[0]]], [[0.5, p.tp[0]], [0.25, p.tp[1]], [0.25, p.tp[2]]]][k];
const total = (p: Prices, k: number) => pays(p, k).reduce((sum, [part, price]) => sum + part * p.coins * (price - p.entry), -COSTS);
export function FourEnds({ w, p }: { w: PlanWords["ends"]; p: Prices }) {
  const [k, setK] = useState(0);
  const y = planScale(p, 0.3);
  const path: Ohlc[] = drawn(p, PATHS[k], 4, 2);
  return (
    <figure className="fourends side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((t, i) => (
          <button key={t} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {t} <small className="num">{signed(total(p, i))}</small>
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Sums rows={[{ name: w.result, sum: signed(total(p, k)), ink: k ? "up" : "down" }]} />
        <p className="ends-sum num">
          {pays(p, k).map(([part, price], i) => (
            <span key={i}>
              {part * p.coins} × {signed(price - p.entry) || "₹0"}
            </span>
          ))}
          <span>−₹{COSTS}</span>
        </p>
      </div>
      <Plot of={path} y={y} alt={w.alt} back={(at) => [p.stop, p.entry, ...p.tp].map((v, i) => <Rule key={v} d={`M0 ${at.y(v)}H620`} ink={COLOR[i]} dashed={i > 0} />)} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Habits({ w, p }: { w: PlanWords["habits"]; p: Prices }) {
  const [k, setK] = useState<number>();
  const plan = [total(p, 0), total(p, 3)];
  const whole = (price: number) => p.coins * (price - p.entry) - COSTS;
  const bad = k === undefined ? plan : [[whole(p.away), plan[1]], [plan[0], whole(p.early)], [whole(p.night), plan[1]]][k];
  const widest = Math.abs(whole(p.night));
  const bars = (name: string, [worst, best]: number[]) => (
    <div className="habit-row">
      <p>{name}</p>
      <div className="num">
        <span>
          <i style={{ transform: `scaleX(${Math.abs(worst) / widest})` }} />
          <b data-ink="down">{signed(worst)}</b>
        </span>
        <span>
          <i style={{ transform: `scaleX(${best / widest})` }} />
          <b data-ink="up">{signed(best)}</b>
        </span>
      </div>
    </div>
  );
  return (
    <figure className="habits3">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="habit-say" aria-live="polite">
        {k === undefined ? "" : w.says[k]}
      </p>
      <p className="habit-head">
        <span>{w.worst}</span> <span>{w.best}</span>
      </p>
      {bars(w.plan, plan)}
      <div aria-live="polite">{bars(w.habit, bad)}</div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
