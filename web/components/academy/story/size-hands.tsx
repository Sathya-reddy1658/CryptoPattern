"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { SizeWords } from "@/lib/ui/stories/size";
import { Cold, Picks } from "./cold";
import { End, inr, Pull, Sums } from "./hands";

const START = 50_000;
const COST = 0.3;
const after = (risk: number, n: number) => START * (1 - risk) ** n;
const trade = (lose: number, stop: number) => lose / ((stop + COST) / 100);

/** An account as a stack of fine lines. A dark cover comes down over what is gone. */
const Column = ({ name, sum, ink }: { name: string; sum: number; ink: string }) => (
  <div className="column">
    <div style={{ color: ink }}>
      <i style={{ transform: `scaleY(${1 - sum / START})` }} />
    </div>
    <p>
      {name} <b className="num">{inr(sum)}</b>
    </p>
  </div>
);

export function Eleven({ w, name }: { w: SizeWords["open"]; name: string }) {
  const [n, setN] = useState(0);
  return (
    <Cold
      look="eleven"
      name={name}
      done={n === 11}
      w={w}
      art={
        <div className="columns" role="group" aria-label={w.alt}>
          {[0.01, 0.1].map((risk, i) => (
            <Column key={risk} name={w.who[i]} sum={after(risk, n)} ink={i ? "var(--down)" : "var(--gold)"} />
          ))}
        </div>
      }
    >
      <p className="num" aria-live="polite">
        {fill(w.of, { n })}
      </p>
      <button type="button" className="hold" onClick={() => setN(n + 1)}>
        {w.hand}
      </button>
    </Cold>
  );
}

export function TheSum({ w }: { w: SizeWords["sum"] }) {
  const [lose, setLose] = useState(500);
  const [stop, setStop] = useState(5);
  const size = trade(lose, stop);
  return (
    <figure className="thesum">
      <div aria-live="polite">
        <Sums rows={[{ name: w.size, sum: inr(size), ink: "gold" }]} />
        <p className="formula num">{fill(w.formula, { lose: inr(lose), stop })}</p>
      </div>
      <Pull name={w.lose} show={inr(lose)} say={`${inr(lose)}. ${w.size}: ${inr(size)}`} min={100} max={1000} step={50} value={lose} on={setLose} />
      <Pull name={w.stop} show={`${stop}%`} say={`${stop}%. ${w.size}: ${inr(size)}`} min={1} max={12} step={0.5} value={stop} on={setStop} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const STOPS = [2, 5, 10];
export function SameLoss({ w }: { w: SizeWords["three"] }) {
  const [k, setK] = useState(0);
  const [way, setWay] = useState(0);
  const cut = STOPS[k] + COST;
  const size = way ? 20_000 : trade(500, STOPS[k]);
  const loss = (size * cut) / 100;
  // The width is the trade, the height is the loss in percent, so the area is the loss in rupees.
  const [wide, tall] = [(size / 22_000) * 100, (cut / 10.3) * 100];
  return (
    <figure className="sameloss side">
      <Picks name={w.set} of={w.way} at={way} on={setWay} />
      <Picks name={w.loss} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.trade, sum: inr(size) }, { name: w.loss, sum: `−${inr(loss)}`, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 440 260" role="img" aria-label={w.alt}>
        <path d="M4 256V4M4 256H436" stroke="#4a5068" strokeWidth={2} />
        <rect x={6} y={254 - tall * 2.48} width={wide * 4.28} height={tall * 2.48} fill="var(--down)" fillOpacity={0.3} stroke="var(--down)" strokeWidth={2} className="area" />
      </svg>
      <p className="area-say">{way ? w.luck : w.same}</p>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function LosingRun({ w }: { w: SizeWords["run"] }) {
  const [risk, setRisk] = useState(1);
  const left = after(risk / 100, 11);
  const down = Math.round((1 - left / START) * 100);
  return (
    <figure className="losingrun side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.left, sum: inr(left), ink: risk > 3 ? "down" : "gold" }, { name: w.down, sum: `−${down}%`, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 480 220" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
        {Array.from({ length: 12 }, (_, i) => {
          const h = (after(risk / 100, i) / START) * 210;
          return (
            <g key={i}>
              <rect x={i * 40 + 4} y={8} width={32} height={210} fill="#1b1f2e" />
              <rect x={i * 40 + 4} y={218 - h} width={32} height={h} fill={risk > 3 ? "var(--down)" : "var(--gold)"} fillOpacity={0.75} />
            </g>
          );
        })}
      </svg>
      <Pull name={w.hand} show={`${risk}%`} say={`${risk}%. ${w.left}: ${inr(left)}`} min={1} max={10} step={1} value={risk} on={setRisk} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function ClimbBack({ w }: { w: SizeWords["climb"] }) {
  const [lost, setLost] = useState(10);
  const need = Math.round((1 / (1 - lost / 100) - 1) * 100);
  return (
    <figure className="climbback side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.hand, sum: `−${lost}%`, ink: "down" }, { name: w.need, sum: `+${need}%`, ink: need > 60 ? "gold" : undefined }]} />
      </div>
      <svg viewBox="0 0 440 260" role="img" aria-label={w.alt}>
        <path d="M4 256H436" stroke="#4a5068" strokeWidth={2} />
        <rect x={60} y={254 - lost * 0.62} width={120} height={lost * 0.62} fill="var(--down)" fillOpacity={0.3} stroke="var(--down)" strokeWidth={2} />
        <rect x={260} y={254 - need * 0.62} width={120} height={need * 0.62} fill="var(--gold)" fillOpacity={0.24} stroke="var(--gold)" strokeWidth={2} />
      </svg>
      <Pull name={w.hand} show={`${lost}%`} say={`${lost}%. ${w.need}: ${need}%`} min={5} max={80} step={5} value={lost} on={setLost} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const SIZE = 9434;
export function TooFast({ w }: { w: SizeWords["gap"] }) {
  const [fall, setFall] = useState(5);
  const loss = Math.round((SIZE * (fall + COST)) / 100);
  return (
    <figure className="toofast side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.planned, sum: "−₹500" }, { name: w.real, sum: `−${inr(loss)}`, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 440 250" role="img" aria-label={w.alt}>
        <path d={`M20 12H190V${12 + fall * 5}H420`} fill="none" stroke="#f6f1e8" strokeWidth={5} />
        <path d="M190 37H440" stroke="var(--gold)" strokeWidth={3} strokeDasharray="8 7" />
        <path d="M190 232H440" stroke="var(--down)" strokeWidth={3} strokeDasharray="8 7" />
        <text x={436} y={31} textAnchor="end" fill="var(--gold)">−5%</text>
        <text x={436} y={224} textAnchor="end" fill="var(--down-text)">−44%</text>
      </svg>
      <p className="note">{w.marks}</p>
      <Pull name={w.hand} show={`−${fall}%`} say={`−${fall}%. ${w.real}: ${inr(loss)}`} min={5} max={44} step={1} value={fall} on={setFall} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Doubling({ w }: { w: SizeWords["double"] }) {
  const [n, setN] = useState(0);
  const calm = after(0.01, n);
  const wild = START - 500 * (2 ** n - 1);
  const next = [calm * 0.01, 500 * 2 ** n];
  return (
    <figure className="doubling">
      <div className="columns" role="group" aria-label={w.alt} aria-live="polite">
        {[calm, wild].map((sum, i) => (
          <div key={w.way[i]}>
            <Column name={w.way[i]} sum={sum} ink={i ? "var(--down)" : "var(--gold)"} />
            <p className="next-loss">
              {w.next} <b className="num" data-ink={i ? "down" : undefined}>{inr(next[i])}</b>
            </p>
          </div>
        ))}
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 5 ? 0 : n + 1)}>
        {n === 5 ? w.again : `${w.hand} (${n}/5)`}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
