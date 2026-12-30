"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { HoleWords } from "@/lib/ui/stories/hole";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, Pull, Sums } from "./hands";

const rupees = (n: number) => `₹${n.toFixed(2).replace(".00", "")}`;

// The gap lies between 100 and 103. Afterwards the price comes near it and never into it.
const NEVER = [
  ...walkThrough([96, 98.4, 96.6, 99], 3, 4),
  { open: 99, close: 106.4, high: 106.9, low: 98.7 },
  { open: 106.4, close: 108, high: 108.6, low: 104.4 },
  ...walkThrough([108, 112, 107, 114, 109, 117, 112, 119, 111, 115, 108, 113, 110, 118], 8, 21).slice(0, 100),
];
const AFTER = 11;
export function KeepWaiting({ w, name }: { w: HoleWords["open"]; name: string }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="waiting"
      name={name}
      done={done}
      w={w}
      art={
        <Plot
          of={NEVER}
          n={AFTER + n}
          y={scaleY(94, 121, 320)}
          wick={1.2}
          alt={w.alt}
          back={({ x, y }) => (
            <>
              <rect x={x(9)} width={620} y={y(103)} height={y(100) - y(103)} fill="var(--gold)" fillOpacity={0.25} />
              <Rule d={`M${x(9)} ${y(103)}H620M${x(9)} ${y(100)}H620`} />
            </>
          )}
        />
      }
    >
      <Pull
        name={w.hand}
        show={String(n)}
        say={String(n)}
        min={0}
        max={100}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === 100) setDone(true);
        }}
      />
    </Cold>
  );
}

export function ThirdLow({ w, k }: { w: HoleWords["three"]; k: number }) {
  const [low, setLow] = useState(103);
  const gap = low > 100;
  const y = scaleY(94, 111, 300);
  return (
    <figure className="thirdlow side">
      <Verdict big={gap ? w.yes : w.no} ink={gap ? "gold" : undefined}>
        <span className="num">{gap ? fill(w.yesSay, { a: rupees(100 * k), b: rupees(low * k) }) : w.noSay}</span>
      </Verdict>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        {gap && <rect width={400} y={y(low)} height={y(100) - y(low)} fill="var(--gold)" fillOpacity={0.28} />}
        <path d={`M60 ${y(100)}H400`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
        <path d={`M250 ${y(low)}H400`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
        <Bars
          of={[
            { open: 96.5, close: 98.8, high: 100, low: 95.6 },
            { open: 98.8, close: 106, high: 106.6, low: 98.2 },
            { open: 106, close: 108.4, high: 109.4, low },
          ]}
          x={(i) => 80 + i * 105}
          y={y}
          w={46}
          wick={4}
        />
        {[1, 2, 3].map((n) => (
          <text key={n} x={80 + (n - 1) * 105} y={296} textAnchor="middle" fill="#a9adbd" fontSize={18} fontWeight={700}>
            {n}
          </text>
        ))}
      </svg>
      <Pull name={w.hand} show={rupees(low * k)} say={`${rupees(low * k)}. ${gap ? w.yes : w.no}`} min={98} max={105} step={0.5} value={low} on={setLow} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const MAP = [...NEVER.slice(0, AFTER), ...walkThrough([108, 112, 106, 109, 103.6], 4, 6)];
export function ThreePlaces({ w }: { w: HoleWords["care"] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="places side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {k === undefined ? w.none : w.says[k]}
      </p>
      <Plot
        of={MAP}
        slots={34}
        y={scaleY(93, 114, 320)}
        alt={w.alt}
        back={({ x, y }) => (
          <>
            <rect x={x(9)} width={620} y={y(103)} height={y(100) - y(103)} fill="var(--gold)" fillOpacity={0.2} />
            {k === 2 && <rect x={x(9)} width={620} y={y(100)} height={320} fill="var(--down)" fillOpacity={0.2} />}
          </>
        )}
        front={({ x, y }) => k !== undefined && k < 2 && <Rule d={`M${x(9)} ${y(k ? 100 : 103)}H620`} />}
      />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Shares of all gaps, from study/gap-facts.json. */
export function HowLong({ w, of }: { w: HoleWords["count"]; of: { touched: number; filled: number }[] }) {
  const [k, setK] = useState(0);
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const [filled, touched] = [of[k].filled, of[k].touched].map((v) => Math.round(v * 100));
  return (
    <figure className="howlong side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.touched, sum: pct(of[k].touched) }, { name: w.filled, sum: pct(of[k].filled), ink: "gold" }]} />
      </div>
      <svg viewBox="0 0 400 200" role="img" aria-label={w.alt}>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={(i % 20) * 20 + 3} y={Math.floor(i / 20) * 40 + 4} width={14} height={32} fill={i < filled ? "var(--gold)" : i < touched ? "none" : "#2c3145"} fillOpacity={0.85} stroke={i < touched ? "var(--gold)" : "none"} strokeWidth={1.5} />
        ))}
      </svg>
      <p>{w.note}</p>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function YouMove({ w, p, k }: { w: HoleWords["plan"]; p: HoleWords["p"]; k: number }) {
  const [at, setAt] = useState(107);
  const state = at > 103 ? 0 : at >= 100 ? 1 : at > 98.5 ? 2 : 3;
  const big = [w.wait, w.in, w.gone, w.out][state];
  const say = [w.waitSay, fill(w.inSay, { e: rupees(p.top), s: rupees(p.stop), r: rupees(p.top - p.stop) }), w.goneSay, w.outSay][state];
  const y = scaleY(97, 109.4, 300);
  const row = (price: number, ink: string, text: string) => (
    <g key={text}>
      <path d={`M0 ${y(price)}H400`} stroke={ink} strokeWidth={2} />
      <text x={396} y={y(price) - 7} textAnchor="end" fill={ink} fontSize={17} fontWeight={700}>
        {text} {rupees(price * k)}
      </text>
    </g>
  );
  return (
    <figure className="youmove side">
      <Verdict big={big} ink={state === 1 ? "gold" : state > 1 ? "down" : undefined}>
        <span className="num">{say}</span>
      </Verdict>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        <rect width={400} y={y(103)} height={y(100) - y(103)} fill="var(--gold)" fillOpacity={0.2} />
        {row(107.5, "var(--up)", w.names[0])}
        {row(103, "#f6f1e8", w.names[1])}
        {row(98.5, "var(--down-text)", w.names[2])}
        <path d={`M60 ${y(108.6)}V${y(at)}`} stroke="#8b90a5" strokeWidth={3} strokeDasharray="4 6" />
        <circle cx={60} cy={y(at)} r={11} fill="#f6f1e8" />
        <text x={84} y={y(at) + 7} fill="#f6f1e8" fontSize={21} fontWeight={800}>
          {rupees(at * k)}
        </text>
      </svg>
      <Pull name={w.hand} show={rupees(at * k)} say={`${rupees(at * k)}. ${big}`} min={98.5} max={108} step={0.5} value={at} on={setAt} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
