"use client";

import { useState } from "react";
import type { TemperWords } from "@/lib/ui/stories/temper";
import { seeded } from "@/lib/ui/random";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, Plot, Rule } from "./bars";
import { Cold, Picks } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

/** Thirty days of small steps, then ten minutes. */
const MONTH = [0, 120, 60, 240, 180, 330, 420, 360, 510, 600, 540, 720, 810, 750, 900, 1050, 990, 1170, 1260, 1200, 1380, 1500, 1440, 1620, 1740, 1860, 1800, 2010, 2160, 2400];
const NIGHT = [2400, 2400, 2250, 1980, 1900, 1550, 1210, 900, 760, 420, 0];
export function Tuesday({ w, name }: { w: TemperWords["open"]; name: string }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const y = (v: number) => 300 - v * 0.115;
  const points = [...MONTH.map((v, i) => `${i * 13},${y(v)}`), ...NIGHT.slice(1, n + 1).map((v, i) => `${377 + (i + 1) * 23},${y(v)}`)].join(" ");
  return (
    <Cold
      look="tuesday"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.now, sum: signed(NIGHT[n]) || "₹0", ink: n > 1 ? "down" : "gold" }]} />
          <svg viewBox="0 0 620 310" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
            <rect x={377} width={243} height={310} fill="#8b90a5" fillOpacity={0.13} />
            <path d="M0 300H620" stroke="#4a5068" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <polyline points={points} fill="none" stroke={n > 1 ? "var(--down)" : "var(--gold)"} strokeWidth={4} vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      }
    >
      <p className="moment" aria-live="polite">
        {w.moments[n < 1 ? 0 : n < 4 ? 1 : n < 7 ? 2 : 3]}
      </p>
      <Pull
        name={w.hand}
        show={String(n)}
        say={`${w.hand} ${n}. ${inr(NIGHT[n])}`}
        min={0}
        max={10}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === 10) setDone(true);
        }}
      />
    </Cold>
  );
}

const ROCKET = walkThrough([60, 61, 60, 63, 66, 79, 70, 66], 5, 6);
const HURRY = walkThrough([80, 72, 75, 70, 74, 69, 72, 67], 5, 9);
const SLIDE = walkThrough([100, 101, 97, 98.6, 94.6, 95.6, 91.8, 90], 5, 3);
export function Feelings({ w }: { w: TemperWords["three"] }) {
  const [k, setK] = useState(0);
  const [calm, setCalm] = useState(false);
  const of = [ROCKET, HURRY, SLIDE][k];
  return (
    <figure className="feelings side">
      <Picks
        name={w.set}
        of={w.picks}
        at={k}
        on={(i) => {
          setK(i);
          setCalm(false);
        }}
      />
      <div className="feeling" aria-live="polite" data-calm={calm}>
        <b>{w.quotes[k]}</b>
        <p>{(calm ? w.rules : w.feel)[k]}</p>
      </div>
      <Plot
        of={of}
        alt={w.alt}
        front={({ x, y }) =>
          k === 0 ? (
            !calm && <Dot x={x(24)} y={y(79)} ink="var(--gold)" />
          ) : k === 1 ? (
            (calm ? [4] : [4, 9, 11, 14, 17, 19, 22, 24, 27, 29]).map((i) => <Dot key={i} x={x(i)} y={y(of[i].close)} ink={i === 4 ? "#f6f1e8" : "var(--gold)"} />)
          ) : (
            <>
              <Rule d={`M0 ${y(94)}H620`} ink={calm ? "var(--gold)" : "#5b6076"} dashed={!calm} />
              {!calm && <Rule d={`M${x(19)} ${y(92)}H620`} ink="var(--down)" />}
            </>
          )
        }
      />
      <button type="button" className="hold needs-hand" onClick={() => setCalm(!calm)}>
        {w.show[calm ? 1 : 0]}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const tossed = (round: number) => {
  const rand = seeded(round * 31 + 5);
  const heads = Array.from({ length: 100 }, () => rand() < 0.5);
  let [best, start, run] = [0, 0, 0];
  heads.forEach((h, i) => {
    run = h ? run + 1 : 0;
    if (run > best) [best, start] = [run, i - run + 1];
  });
  return { heads, best, start };
};
export function Toss({ w }: { w: TemperWords["toss"] }) {
  const [round, setRound] = useState(0);
  const { heads, best, start } = tossed(round);
  // Every round is listed, the short runs too.
  const all = Array.from({ length: Math.min(round, 8) }, (_, i) => tossed(round - Math.min(round, 8) + 1 + i).best);
  return (
    <figure className="toss side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.run, sum: round ? best : "?", ink: "gold" }]} />
      </div>
      <svg viewBox="0 0 500 210" role="img" aria-label={w.alt}>
        {heads.map((h, i) => {
          const [cx, cy] = [(i % 20) * 25 + 12, Math.floor(i / 20) * 42 + 21];
          const lit = round > 0 && i >= start && i < start + best;
          return round === 0 ? (
            <circle key={i} cx={cx} cy={cy} r={3} fill="#3a4056" />
          ) : (
            <circle key={i} cx={cx} cy={cy} r={8} fill={lit ? "var(--gold)" : h ? "#8b90a5" : "none"} stroke={lit ? "var(--gold)" : "#5b6076"} strokeWidth={2} />
          );
        })}
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setRound(round + 1)}>
        {round ? w.again : w.hand}
      </button>
      <p className="runs num">{round > 0 && `${w.all}: ${all.join(", ")}`}</p>
      <p className="think">
        {w.think} <b>{w.bad}</b> <b>{w.good}</b>
      </p>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const QUIET = walkThrough([50, 51.4, 49.2, 50.8, 49.4, 50.6, 49.6, 50.3], 6, 8);
export function Bored({ w }: { w: TemperWords["bored"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="bored side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.cost, sum: k === undefined ? "?" : k ? "₹0" : "₹60", ink: k === 0 ? "down" : k ? "up" : undefined }]} />
      </div>
      <Plot of={QUIET} y={(p) => 160 - (p - 50) * 22} alt={w.alt} />
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Nothing here is counted, stored or sent. Two marks only make the advice stand out. */
export function Signs({ w }: { w: TemperWords["signs"] }) {
  const [on, setOn] = useState<number[]>([]);
  return (
    <figure className="signs">
      <div className="sign-list" role="group" aria-label={w.set}>
        {w.of.map((s, i) => (
          <button key={s} type="button" aria-pressed={on.includes(i)} onClick={() => setOn(on.includes(i) ? on.filter((k) => k !== i) : [...on, i])}>
            {s}
          </button>
        ))}
      </div>
      <figcaption data-loud={on.length > 1}>
        <p className="sign-end">{w.end}</p>
        <p>{w.why}</p>
        <p>
          {w.line} <a href="tel:14416" className="num">14416</a>
        </p>
      </figcaption>
    </figure>
  );
}
