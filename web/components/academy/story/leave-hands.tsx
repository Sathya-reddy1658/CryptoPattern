"use client";

import { useState } from "react";
import type { LeaveWords } from "@/lib/ui/stories/leave";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, Pull, Sums } from "./hands";

const rupees = (n: number) => `₹${n.toFixed(2).replace(".00", "")}`;
/** The old ceiling as a zone, and the stop under it. */
const [LOW, TOP, STOP] = [97.5, 100.5, 97];

const STUCK = walkThrough([97, 99.7, 95.8, 99.5, 96.6, 99.7, 97.4, 104], 5, 17);
export function Finger({ w, name }: { w: LeaveWords["open"]; name: string }) {
  const [k, setK] = useState<number>();
  return (
    <Cold look="finger" name={name} done={k !== undefined} w={{ ...w, later: w.later[k ?? 0] }} art={<Plot of={STUCK} alt={w.alt} front={({ y }) => <Rule d={`M0 ${y(100)}H620`} dashed />} />}>
      <div className="duo">
        {w.picks.map((p, i) => (
          <button key={p} type="button" onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
    </Cold>
  );
}

const LEFT = walkThrough([94, 99.4, 95, 99.2, 96.5, 98.2], 4, 6);
export function WhereClosed({ w, k }: { w: LeaveWords["close"]; k: number }) {
  const [close, setClose] = useState(99);
  const out = close > TOP;
  const y = scaleY(93, 105.4, 300);
  return (
    <figure className="whereclosed side">
      <Verdict big={out ? w.outBig : w.inBig} ink={out ? "gold" : undefined}>
        {out ? w.outSay : w.inSay}
      </Verdict>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        <rect width={400} y={y(TOP)} height={y(LOW) - y(TOP)} fill="var(--gold)" fillOpacity={0.16} stroke="var(--gold)" strokeOpacity={0.6} />
        <Bars of={LEFT} x={(i) => 12 + i * 13} y={y} w={8} wick={1.5} />
        <Bars of={[{ open: 98.2, high: 104.6, low: 97.8, close }]} x={() => 330} y={y} w={44} wick={4} />
        <text x={8} y={y(TOP) - 9} fill="var(--gold)" fontSize={18} fontWeight={700}>
          {w.zone}
        </text>
      </svg>
      <Pull name={w.hand} show={rupees(close * k)} say={`${rupees(close * k)}. ${out ? w.outBig : w.inBig}`} min={96} max={104} step={0.5} value={close} on={setClose} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const TOO = [walkThrough([96, 99.5, 97, 104, 100.4, 106, 104.5, 109], 5, 3), walkThrough([96, 99.5, 97, 104, 103.6, 107.5, 106.4, 111], 5, 3)];
export function ChaseOrWait({ w, k }: { w: LeaveWords["wait"]; k: number }) {
  const [at, setAt] = useState(104);
  const [way, setWay] = useState(0);
  const of = TOO[way];
  const y = scaleY(94, 112, 320);
  // The price stands at 104 at the close of candle 14. From there on, an order waits.
  const hit = at === 104 ? 14 : of.findIndex((c, i) => i > 14 && c.low <= at);
  const risk = at - STOP;
  return (
    <figure className="chasewait side">
      <Picks name={w.set} of={w.picks} at={way} on={setWay} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.risk, sum: rupees(risk * k), ink: "down" }, { name: w.percent, sum: `${((risk / at) * 100).toFixed(1)}%` }]} />
        <p className="road-say">{hit < 0 ? w.missed : w.got}</p>
      </div>
      <div className="lined num">
        <Plot
          of={of}
          y={y}
          alt={w.alt}
          back={(p) => <rect width={620} y={p.y(TOP)} height={p.y(LOW) - p.y(TOP)} fill="var(--gold)" fillOpacity={0.14} />}
          front={(p) => (
            <>
              <Rule d={`M${p.x(14)} ${p.y(at)}H620`} ink="#f6f1e8" dashed={hit < 0} />
              <Rule d={`M${p.x(14)} ${p.y(STOP)}H620`} ink="var(--down)" />
              {hit >= 0 && <Dot x={p.x(hit)} y={p.y(at)} />}
            </>
          )}
        />
        <span data-ink="down" style={{ top: `${(y(STOP) / 320) * 100}%`, right: 0 }}>
          {w.names[1]} {rupees(STOP * k)}
        </span>
      </div>
      <Pull name={w.hand} show={rupees(at * k)} say={`${rupees(at * k)}. ${hit < 0 ? w.missed : w.got}`} min={100.5} max={104} step={0.5} value={at} on={setAt} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const SAME = walkThrough([96, 99.6, 96.8, 99.4, 97, 103.4], 4, 12);
const ENDS = [walkThrough([103.4, 101.8, 98.4, 95.4], 4, 5), walkThrough([103.4, 101.8, 105, 107.6], 4, 5)];
/** The first candles after the breakout are the same in both charts. */
const HALF = ENDS[0].slice(0, 4);
export function Twins({ w }: { w: LeaveWords["fake"] }) {
  const [n, setN] = useState(0);
  const y = scaleY(94, 109, 320);
  return (
    <figure className="fake">
      <div className="twins" role="group" aria-label={w.alt}>
        {ENDS.map((e, i) => (
          <div key={i} aria-live="polite">
            <p>
              {w.names[i]}
              <b data-ink={i ? "gold" : "down"}>{n > 6 && w.after[i]}</b>
            </p>
            <Plot of={[...SAME, ...HALF, ...e.slice(4)]} n={SAME.length + n} y={y} alt="" back={(p) => <rect width={620} y={p.y(TOP)} height={p.y(LOW) - p.y(TOP)} fill="var(--gold)" fillOpacity={0.16} />} />
          </div>
        ))}
      </div>
      <p className="road-say" aria-live="polite">
        {n > 6 ? w.say : w.same}
      </p>
      <Pull name={w.hand} say={n > 6 ? w.say : w.same} min={0} max={12} step={1} value={n} on={setN} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}
