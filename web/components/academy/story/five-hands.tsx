"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { FiveWords } from "@/lib/ui/stories/five";
import { Cold, Picks } from "./cold";
import { End, inr, Pull, Sums } from "./hands";

/** Moves are fractions of 1, from study/course-facts.json. */
export type Coin = { name: string; day: number; bad: number; fell: number };
const pct = (v: number) => `−${Math.abs(v * 100).toFixed(1)}%`;

/** What ₹10,000 in each coin is worth, as fine lines that a cover hides from above. */
const Stacks = ({ coins, bought, fallen, alt, moves }: { coins: Coin[]; bought: number; fallen: boolean; alt: string; moves?: number[] }) => (
  <div className="stacks num" role="group" aria-label={alt}>
    {coins.map((c, i) => {
      const move = moves?.[i] ?? c.day;
      return (
        <div key={c.name} data-on={i < bought}>
          <div className="stack">
            <i style={{ transform: `scaleY(${i < bought ? (fallen ? -move * 2.6 : 0) : 1})` }} />
          </div>
          <p>
            {c.name} <b>{i < bought && fallen ? pct(move) : ""}</b>
          </p>
        </div>
      );
    })}
  </div>
);

export function SpreadIt({ w, coins, name }: { w: FiveWords["open"]; coins: Coin[]; name: string }) {
  const [n, setN] = useState(0);
  const fallen = n > 5;
  return (
    <Cold
      look="spreadit"
      name={name}
      done={fallen}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.now, sum: inr(fallen ? 50_000 - 7_860 : Math.min(n, 5) * 10_000), ink: fallen ? "down" : "gold" }]} />
          <Stacks coins={coins} bought={Math.min(n, 5)} fallen={fallen} alt={w.alt} />
        </>
      }
    >
      <button type="button" className="hold" onClick={() => setN(n + 1)}>
        {n < 5 ? fill(w.add, { c: coins[n].name }) : w.day}
      </button>
    </Cold>
  );
}

export function BadDays({ w, coins, all }: { w: FiveWords["string"]; coins: Coin[]; all: { fell: number; bad: number } }) {
  const [k, setK] = useState(0);
  const { fell, bad } = k < 5 ? coins[k] : all;
  return (
    <figure className="baddays side">
      <Picks name={w.set} of={[...coins.map((c) => c.name), w.all]} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.fell, sum: fill(w.of, { n: fell }), ink: "down" }, { name: w.average, sum: pct(bad) }]} />
      </div>
      <svg viewBox="0 0 435 180" role="img" aria-label={w.alt}>
        {Array.from({ length: 87 }, (_, i) => (
          <path key={i} d={`M${(i % 29) * 15 + 7} ${Math.floor(i / 29) * 60 + 8}v${i < fell ? 44 : 14}`} stroke={i < fell ? "var(--down)" : "#5b6076"} strokeWidth={5} />
        ))}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const SPOTS = [[70, 50], [330, 50], [365, 165], [200, 235], [35, 165]];
export function Strings({ w, coins }: { w: FiveWords["why"]; coins: Coin[] }) {
  const [k, setK] = useState<number>();
  const drop = k === undefined ? 0 : 14;
  return (
    <figure className="strings side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <svg viewBox="0 0 400 290" role="img" aria-label={w.alt}>
        {SPOTS.map(([x, y], i) => (
          <path key={i} d={`M200 ${130 + drop}L${x} ${y + drop}`} stroke={k === undefined ? "#5b6076" : "var(--down)"} strokeWidth={k === undefined ? 1.5 : 3} strokeDasharray={k === undefined ? "5 6" : undefined} />
        ))}
        {[["Bitcoin", 200, 130, 46] as const, ...coins.map((c, i) => [c.name, SPOTS[i][0], SPOTS[i][1], 34] as const)].map(([name, x, y, r]) => (
          <g key={name} className="knot" style={{ transform: `translateY(${drop}px)` }}>
            <circle cx={x} cy={y} r={r} fill="#0e1018" stroke={r > 40 ? "var(--gold)" : "#a9adbd"} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fill="#f6f1e8" fontSize={r > 40 ? 17 : 13} fontWeight={700}>
              {name}
            </text>
          </g>
        ))}
      </svg>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function ThatDay({ w, coins, btc }: { w: FiveWords["day"]; coins: Coin[]; btc: number }) {
  const [k, setK] = useState(0);
  const rows = k === 1 ? [{ name: "Bitcoin", move: btc }] : coins.map((c) => ({ name: c.name, move: k ? c.bad : c.day }));
  return (
    <figure className="thatday side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.lost, sum: `−₹${["7,860", "7,010", "4,300"][k]}`, ink: "down" }]} />
      </div>
      <dl className="falls num" aria-label={w.alt}>
        {rows.map((r) => (
          <div key={r.name}>
            <dt>{r.name}</dt>
            <dd>
              <i style={{ transform: `scaleX(${Math.abs(r.move) * 5})` }} />
              <b>{pct(r.move)}</b>
            </dd>
          </div>
        ))}
      </dl>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OneLimit({ w }: { w: FiveWords["cap"] }) {
  const [n, setN] = useState(5);
  const [each, setEach] = useState(500);
  const sum = n * each;
  const over = sum > 1000;
  return (
    <figure className="onelimit side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.you, sum: inr(each) }, { name: w.market, sum: inr(sum), ink: over ? "down" : "gold" }]} />
        <p className="road-say">{over ? w.over : w.under}</p>
      </div>
      <svg viewBox="0 0 400 130" role="img" aria-label={w.alt}>
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={i * each * 0.13 + 2} y={30} width={each * 0.13 - 4} height={70} fill={(i + 1) * each > 1000 ? "var(--down)" : "var(--gold)"} fillOpacity={0.28} stroke={(i + 1) * each > 1000 ? "var(--down)" : "var(--gold)"} strokeWidth={2} />
        ))}
        <path d="M131 10V122" stroke="#f6f1e8" strokeWidth={3} />
        <text x={139} y={22} fill="#f6f1e8" fontSize={17} fontWeight={700}>
          ₹1,000
        </text>
      </svg>
      <Pull name={w.open} show={String(n)} say={`${n}. ${w.market} ${inr(sum)}`} min={1} max={6} step={1} value={n} on={setN} />
      <Pull name={w.each} show={inr(each)} say={`${inr(each)}. ${w.market} ${inr(sum)}`} min={250} max={500} step={250} value={each} on={setEach} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function FourLooks({ w }: { w: FiveWords["before"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="fourlooks side">
      <Picks name={w.set} of={w.of.map((o) => o[0])} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {w.of[k][1]}
      </p>
      <svg viewBox="0 0 400 200" role="img" aria-label={w.alt}>
        {k === 0 && (
          <>
            <path d="M0 40H400" stroke="var(--gold)" strokeWidth={4} />
            <polyline points="0,180 50,120 90,150 150,80 190,110 250,52 300,82 350,48" fill="none" stroke="#f6f1e8" strokeWidth={4} />
            <circle cx={350} cy={48} r={7} fill="#f6f1e8" />
          </>
        )}
        {k === 1 && [40, 120, 200, 280, 360].map((x, i) => <path key={x} d={`M${x} 170V50M${x - 18} 72L${x} 46L${x + 18} 72`} fill="none" stroke={i === 4 ? "var(--gold)" : "#a9adbd"} strokeWidth={5} strokeDasharray={i === 4 ? "8 7" : undefined} />)}
        {k === 2 && (
          <>
            <rect x={20} y={70} width={340} height={26} fill="var(--gold)" fillOpacity={0.3} stroke="var(--gold)" strokeWidth={2} />
            <rect x={220} y={120} width={140} height={63} fill="var(--gold)" fillOpacity={0.3} stroke="var(--gold)" strokeWidth={2} />
            <path d="M10 70V96M10 120V183" stroke="var(--down)" strokeWidth={5} />
          </>
        )}
        {k === 3 && (
          <>
            <path d="M0 90H400" stroke="var(--down)" strokeWidth={3} strokeDasharray="8 7" />
            <polyline points="0,40 90,60 150,48 210,70 210,168 290,160 390,176" fill="none" stroke="#f6f1e8" strokeWidth={4} />
            {[118, 128, 168, 182].map((y, i) => (
              <path key={y} d={`M${i > 1 ? 40 : 120} ${y}H${i > 1 ? 170 : 134}`} stroke="var(--up)" strokeWidth={5} />
            ))}
          </>
        )}
      </svg>
      <End end={w.end} />
    </figure>
  );
}

export function WhatHelps({ w, coins, day }: { w: FiveWords["help"]; coins: Coin[]; day: number }) {
  const [cash, setCash] = useState(0);
  const [six, setSix] = useState(false);
  const lost = (50_000 - cash) * Math.abs(day);
  const n = six ? 6 : 5;
  return (
    <figure className="whathelps side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.lost, sum: `−${inr(Math.round(lost / 10) * 10)}`, ink: "down" }, { name: w.cash, sum: inr(cash), ink: "gold" }]} />
        <p className="road-say">{six ? w.sixSay : w.say}</p>
      </div>
      <svg viewBox="0 0 400 110" role="img" aria-label={w.alt}>
        {Array.from({ length: n }, (_, i) => {
          const wide = ((50_000 - cash) / 50_000) * (400 / n);
          return (
            <g key={i}>
              <rect x={i * wide + 1} y={10} width={Math.max(wide - 2, 0)} height={90} fill="none" stroke="#a9adbd" strokeWidth={1.5} />
              <rect x={i * wide + 1} y={10} width={Math.max(wide - 2, 0)} height={90 * Math.abs(coins[i]?.day ?? day)} fill="var(--down)" />
            </g>
          );
        })}
        <rect x={400 - (cash / 50_000) * 400} y={10} width={(cash / 50_000) * 400} height={90} fill="var(--gold)" fillOpacity={0.28} stroke="var(--gold)" strokeWidth={cash ? 2 : 0} />
      </svg>
      <Pull name={w.cash} show={inr(cash)} say={`${inr(cash)}. ${w.lost} ${inr(lost)}`} min={0} max={50_000} step={5_000} value={cash} on={setCash} />
      <button type="button" className="hold needs-hand" aria-pressed={six} onClick={() => setSix(!six)}>
        {six ? w.less : w.sixth}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
}
