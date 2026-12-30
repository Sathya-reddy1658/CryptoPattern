"use client";

import { useState } from "react";
import type { SignalWords } from "@/lib/ui/stories/signal";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

const [ENTRY, STOP, LATE] = [3000, 2910, 3050];
const TP = [3090, 3180, 3315];
const FEE = 0.2;
const SIZE = 12_500;
const plain = (n: number) => n.toLocaleString("en-IN");
/** What the trade costs in rupees when it is bought at `from` and sold at `to`. */
const cost = (size: number, from: number, to: number) => (size * (((from - to) / from) * 100 + FEE)) / 100;

const CLIMB = [3000, 3002, 2998, 3004, 3009, 3006, 3014, 3021, 3018, 3029, 3037, 3050];
export function Clock({ w, name }: { w: SignalWords["open"]; name: string }) {
  const [m, setM] = useState(0);
  const [done, setDone] = useState(false);
  const k = m / 3;
  const time = m < 28 ? `5:${32 + m}` : `6:0${m - 28}`;
  const y = (p: number) => 130 - (p - 2990) * 1.9;
  return (
    <Cold
      look="clock"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <div className="buzz num">
            <p>
              {w.signal} <span>5:32</span>
            </p>
            <dl>
              {[ENTRY, STOP, TP[0]].map((p, i) => (
                <div key={p}>
                  <dt>{w.rows[i]}</dt>
                  <dd>{plain(p)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Sums rows={[{ name: w.now, sum: plain(CLIMB[k]), ink: k > 2 ? "up" : undefined }]} />
          <svg viewBox="0 0 620 140" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
            <path d={`M0 ${y(ENTRY)}H620`} stroke="var(--gold)" strokeDasharray="8 7" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <polyline points={CLIMB.slice(0, k + 1).map((p, i) => `${i * 56},${y(p)}`).join(" ")} fill="none" stroke="var(--up)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      }
    >
      <Pull
        name={w.hand}
        show={time}
        say={`${time}. ${w.now}: ${plain(CLIMB[k])}`}
        min={0}
        max={33}
        step={3}
        value={m}
        on={(v) => {
          setM(v);
          if (v === 33) setDone(true);
        }}
      />
    </Cold>
  );
}

export function TwoRoads({ w }: { w: SignalWords["same"] }) {
  const [at, setAt] = useState(ENTRY);
  const down = ((at - STOP) / at) * 100;
  const up = ((TP[0] - at) / at) * 100;
  const say = down > 3 * up ? w.bad : down > up + 0.1 ? w.worse : w.fair;
  const y = (p: number) => 20 + (TP[0] - p) * 1.2;
  return (
    <figure className="tworoads side">
      <div aria-live="polite">
        <Sums
          rows={[
            { name: w.down, sum: `${down.toFixed(1)}%`, ink: "down" },
            { name: w.up, sum: `${up.toFixed(1)}%`, ink: "up" },
          ]}
        />
        <p className="road-say">{say}</p>
      </div>
      <svg viewBox="0 0 440 256" role="img" aria-label={w.alt}>
        <path d={`M0 ${y(TP[0])}H440`} stroke="var(--gold)" strokeWidth={2} />
        <path d={`M0 ${y(STOP)}H440`} stroke="var(--down)" strokeWidth={2} />
        <rect x={150} y={y(TP[0])} width={60} height={y(at) - y(TP[0])} fill="var(--up)" fillOpacity={0.3} stroke="var(--up)" strokeWidth={2} />
        <rect x={230} y={y(at)} width={60} height={y(STOP) - y(at)} fill="var(--down)" fillOpacity={0.3} stroke="var(--down)" strokeWidth={2} />
        <path d={`M120 ${y(at)}H320`} stroke="#f6f1e8" strokeWidth={4} />
        <text x={440} y={y(TP[0]) + 24} textAnchor="end" fill="var(--gold)">
          TP1 3,090
        </text>
        <text x={440} y={y(STOP) - 9} textAnchor="end" fill="var(--down-text)">
          Stop 2,910
        </text>
        <text x={110} y={y(at) + 7} textAnchor="end" fill="#f6f1e8">
          {plain(at)}
        </text>
      </svg>
      <Pull name={w.hand} show={plain(at)} say={`${plain(at)}. ${say}`} min={3000} max={3070} step={10} value={at} on={setAt} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// Two edges, 2,900 and 2,990. Then out through the top, back to it, and up a little.
const RANGE = walkThrough([2935, 2984, 2912, 2980, 2906, 2985, 2930, 3062, 2997, 3012], 5, 14);
export function Reason({ w }: { w: SignalWords["reason"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="reason side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <Plot
        of={RANGE}
        alt={w.alt}
        back={({ x, y }) => k !== undefined && <rect x={0} width={x(32)} y={y(2990)} height={y(2900) - y(2990)} fill="var(--gold)" fillOpacity={k ? 0.06 : 0.16} />}
        front={({ x, y }) =>
          k !== undefined && (
            <>
              <Rule d={`M0 ${y(2990)}H620`} />
              {k === 0 && <Rule d={`M0 ${y(2900)}H${x(32)}`} />}
              {k > 0 && <Dot x={x(k === 1 ? 32 : 39)} y={y(k === 1 ? 3010 : 2997)} />}
            </>
          )
        }
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function HowMuch({ w }: { w: SignalWords["size"] }) {
  const [lose, setLose] = useState(400);
  const [late, setLate] = useState(0);
  const size = lose / 0.032;
  const loss = cost(size, late ? LATE : ENTRY, STOP);
  return (
    <figure className="howmuch">
      <Pull name={w.lose} show={inr(lose)} say={`${inr(lose)}. ${w.size}: ${inr(size)}`} min={100} max={1000} step={50} value={lose} on={setLose} />
      <Picks name={w.size} of={w.picks} at={late} on={setLate} />
      <div aria-live="polite">
        <Sums
          rows={[
            { name: w.size, sum: inr(size), ink: "gold" },
            { name: w.loss, sum: `−${inr(loss)}`, ink: "down" },
          ]}
        />
      </div>
      <div className="loss-bars" role="img" aria-label={w.alt}>
        <i style={{ transform: `scaleX(${lose / 1500})` }} />
        <i style={{ transform: `scaleX(${loss / 1500})` }} />
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function PlaceAll({ w }: { w: SignalWords["place"] }) {
  const [n, setN] = useState(0);
  const result = [0, cost(SIZE, ENTRY, 2700), 400, 400][n];
  return (
    <figure className="placeall">
      <ol className="ticket">
        {w.rows.map((r, i) => (
          <li key={r} data-on={i < n}>
            {r} <span>{i < n ? w.on : w.off}</span>
          </li>
        ))}
      </ol>
      <div aria-live="polite">
        <Verdict big={w.says[n]} ink={n === 1 ? "down" : n > 1 ? "gold" : undefined}>
          {w.fall}: <span className="num">{result ? `−${inr(result)}` : "₹0"}</span>
        </Verdict>
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 3 ? 0 : n + 1)}>
        {n === 3 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OneLine({ w }: { w: SignalWords["line"] }) {
  const [on, setOn] = useState<number[]>([]);
  return (
    <figure className="oneline">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((t, i) => (
          <button key={t} type="button" aria-pressed={on.includes(i)} onClick={() => setOn(on.includes(i) ? on.filter((k) => k !== i) : [...on, i])}>
            {t}
          </button>
        ))}
      </div>
      <p className="paper num" aria-live="polite">
        {on.length ? w.parts.filter((_, i) => on.includes(i)).join(", ") : <span>{w.empty}</span>}
      </p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const ROADS = [
  [3050, 3040, 3075, 3110, 3170, 3240],
  [3050, 3000, 3030, 2960, 2910],
  [3050, 3000, 3055, 3090, 3040, 3000],
  [3050, 3000, 3090, 3060, 3180, 3130, 3090],
  [3050, 3000, 3090, 3055, 3180, 3140, 3315],
];
const UNITS = SIZE / ENTRY;
const PAYS = [
  0,
  -400,
  UNITS * 0.5 * 90 - 25,
  UNITS * (0.5 * 90 + 0.25 * 180 + 0.25 * 90) - 25,
  UNITS * (0.5 * 90 + 0.25 * 180 + 0.25 * 315) - 25,
];
export function FiveRoads({ w }: { w: SignalWords["ends"] }) {
  const [k, setK] = useState(0);
  const y = scaleY(2890, 3330, 300);
  const road = (r: number[]) => r.map((p, i) => `${(i / (r.length - 1)) * 510 + 105},${y(p)}`).join(" ");
  const ink = k === 0 ? "#f6f1e8" : k === 1 ? "var(--down)" : "var(--up)";
  return (
    <figure className="fiveroads side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.result, sum: signed(Math.floor(PAYS[k] + 0.4)) || "₹0", ink: k === 1 ? "down" : k ? "up" : undefined }]} />
      </div>
      <div className="lined num">
        <svg viewBox="0 0 620 300" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
          {[STOP, ENTRY, ...TP].map((p, i) => (
            <path key={p} d={`M0 ${y(p)}H620`} stroke={i === 0 ? "var(--down)" : i === 1 ? "#8b90a5" : "var(--gold)"} strokeOpacity={0.7} strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
          ))}
          {ROADS.map((r, i) => i !== k && <polyline key={i} points={road(r)} fill="none" stroke="#4a5068" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
          <polyline points={road(ROADS[k])} fill="none" stroke={ink} strokeWidth={5} vectorEffect="non-scaling-stroke" />
        </svg>
        {["Stop", "Entry", "TP1", "TP2", "TP3"].map((t, i) => (
          <span key={t} className="above" data-ink={i === 0 ? "down" : i > 1 ? "gold" : undefined} style={{ top: `${(y([STOP, ENTRY, ...TP][i]) / 300) * 100}%`, left: 0 }}>
            {t}
          </span>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const NIGHT = walkThrough([3000, 2975, 2990, 2942, 2960, 2920, 2928, 2886, 2896, 2850], 4, 7);
export function JustTonight({ w }: { w: SignalWords["night"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="tonight side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.result, sum: k === undefined ? "?" : k ? "−₹650" : "−₹400", ink: k === undefined ? undefined : "down" }]} />
        <p className="road-say">{k === undefined ? w.none : w.says[k]}</p>
      </div>
      <Plot
        of={NIGHT}
        n={k === undefined ? 21 : NIGHT.length}
        y={scaleY(2835, 3010, 320)}
        alt={w.alt}
        front={({ y }) => (
          <>
            <Rule d={`M0 ${y(STOP)}H620`} ink={k ? "#5b6076" : "var(--down)"} dashed={k === 1} />
            {k === 1 && <Rule d={`M0 ${y(2850)}H620`} ink="var(--down)" />}
          </>
        )}
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
