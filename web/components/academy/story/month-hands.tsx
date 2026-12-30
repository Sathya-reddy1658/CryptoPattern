"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { MonthWords } from "@/lib/ui/stories/month";
import { Cold, Picks, Verdict } from "./cold";
import { End, Pull, Sums } from "./hands";

/** Thirty days as squares. Those before `day` are ticked, `day` itself is lit; `part` lights a range instead. */
export const Thirty = ({ day = 0, part, alt }: { day?: number; part?: [number, number]; alt: string }) => (
  <svg viewBox="0 0 400 124" role="img" aria-label={alt} className="thirty-days">
    {Array.from({ length: 30 }, (_, i) => {
      const d = i + 1;
      const lit = part ? d >= part[0] && d <= part[1] : d === day;
      const [x, y] = [(i % 10) * 40 + 3, Math.floor(i / 10) * 41 + 3];
      return (
        <g key={i}>
          <rect x={x} y={y} width={34} height={34} fill={lit ? "var(--gold)" : "#12141e"} fillOpacity={lit ? 0.3 : 1} stroke={lit ? "var(--gold)" : "#454b62"} strokeWidth={2} />
          {d < day ? (
            <path d={`M${x + 9} ${y + 18}l6 7l11 -15`} fill="none" stroke="var(--gold)" strokeWidth={3} />
          ) : (
            <text x={x + 17} y={y + 22} textAnchor="middle" fill={lit ? "#f6f1e8" : "#8f94aa"} fontSize={14} fontWeight={700}>
              {d}
            </text>
          )}
        </g>
      );
    })}
  </svg>
);

export function DaySeventeen({ w, name }: { w: MonthWords["open"]; name: string }) {
  const [d, setD] = useState(1);
  const [done, setDone] = useState(false);
  const say = w.say[d === 17 ? 4 : d > 13 ? 3 : d > 7 ? 2 : d > 1 ? 1 : 0];
  return (
    <Cold
      look="seventeen"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Thirty day={d} alt={w.alt} />
          <p className="day-say" aria-live="polite">
            {say}
          </p>
        </>
      }
    >
      <Pull
        name={w.hand}
        show={String(d)}
        say={`${w.hand} ${d}. ${say}`}
        min={1}
        max={17}
        step={1}
        value={d}
        on={(v) => {
          setD(v);
          if (v === 17) setDone(true);
        }}
      />
    </Cold>
  );
}

const PARTS: [number, number][] = [[1, 5], [6, 25], [26, 30]];
export function ThreeParts({ w }: { w: MonthWords["days"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="threeparts side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink="gold">
        {w.says[k]}
      </Verdict>
      <Thirty part={PARTS[k]} alt={w.alt} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function TenLate({ w }: { w: MonthWords["missed"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="tenlate side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={k === undefined ? "?" : w.big[k]} ink={k === undefined ? undefined : k ? "gold" : "down"}>
        {k === undefined ? "" : w.says[k]}
      </Verdict>
      <svg viewBox="0 0 400 190" role="img" aria-label={w.alt}>
        <path d="M0 150H400" stroke={k === 0 ? "var(--down)" : "#5b6076"} strokeWidth={2} strokeDasharray="7 6" />
        <path d="M0 42H400" stroke={k === 1 ? "var(--gold)" : "#5b6076"} strokeWidth={2} strokeDasharray="7 6" />
        <polyline points="0,166 40,150 80,158 130,150 170,120 205,130 250,84 290,92 340,50 380,42" fill="none" stroke="#f6f1e8" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={130} cy={150} r={k === 0 ? 11 : 6} fill={k === 0 ? "var(--down)" : "#8f94aa"} />
        <circle cx={380} cy={42} r={k === 1 ? 11 : 6} fill={k === 1 ? "var(--gold)" : "#8f94aa"} />
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
}

const Eleven = ({ on }: { on: number }) => (
  <>
    {Array.from({ length: 11 }, (_, i) => (
      <path key={i} d={`M${i * 36 + 20} 8V60`} stroke={i < on ? "var(--gold)" : "#555b73"} strokeWidth={i < on ? 9 : 4} />
    ))}
  </>
);

export function OnPlan({ w }: { w: MonthWords["score"] }) {
  const [n, setN] = useState(8);
  const share = n / 11;
  const k = share >= 0.9 ? 2 : share >= 0.7 ? 1 : 0;
  return (
    <figure className="onplan side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.hand, sum: `${Math.round(share * 100)}%`, ink: k ? "gold" : "down" }]} />
        <p className="road-say">
          <b>{w.big[k]}.</b> {w.says[k]}
        </p>
      </div>
      <svg viewBox="0 0 400 68" role="img" aria-label={w.alt}>
        <Eleven on={n} />
      </svg>
      <Pull name={w.hand} show={fill(w.of, { n })} say={`${fill(w.of, { n })}. ${w.big[k]}`} min={0} max={11} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function WhoPassed({ w }: { w: MonthWords["two"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="whopassed side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={w.names.map((name, i) => ({ name, sum: (k ? w.plan : w.money)[i], ink: k === i ? ("gold" as const) : ("down" as const) }))} />
        <p className="road-say">{w.says[k]}</p>
      </div>
      <svg viewBox="0 0 400 170" role="img" aria-label={w.alt}>
        {[4, 10].map((on, i) => (
          <g key={on} transform={`translate(0 ${i * 88})`}>
            {k ? <Eleven on={on} /> : <rect x={i ? 200 - 350 * 0.2 : 200} y={12} width={i ? 70 : 180} height={46} fill={i ? "var(--down)" : "var(--gold)"} fillOpacity={0.3} stroke={i ? "var(--down)" : "var(--gold)"} strokeWidth={2} />}
          </g>
        ))}
        {!k && <path d="M200 0V160" stroke="#a9adbd" strokeWidth={2} />}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function SmallSteps({ w }: { w: MonthWords["heart"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="smallsteps side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k === 2 ? "down" : "gold"}>
        {w.says[k]}
      </Verdict>
      <svg viewBox="0 0 400 170" role="img" aria-label={w.alt}>
        <path d="M10 150H120V112H260V44H390" fill="none" stroke="#5b6076" strokeWidth={3} />
        <path d={["M10 150H120V112H260", "M10 150H120V112H260V44H390", "M260 112H120V150H10"][k]} fill="none" stroke={k === 2 ? "var(--down)" : "var(--gold)"} strokeWidth={6} />
        <circle cx={[190, 325, 65][k]} cy={[112, 44, 150][k] - 15} r={11} fill="#f6f1e8" />
      </svg>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
