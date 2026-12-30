"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { StormWords } from "@/lib/ui/stories/storm";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, Plot, Rule } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, Sums } from "./hands";

/** From $4,800 down to $3,782, up to $5,523 and to the close at $5,167. Only these four prices are known, so the rest is a sketch. */
const PATH = [4800, 4710, 4760, 4480, 4560, 4210, 4020, 4130, 3782, 4090, 4350, 4260, 4800, 5120, 5523, 5290, 5167];
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const py = (p: number) => 300 - ((p - 3650) / 2000) * 290;
const way = (n: number) => PATH.slice(0, n + 1).map((p, i) => `${10 + i * 37.5},${py(p)}`).join(" ");

export function FourHours({ w, name }: { w: StormWords["open"]; name: string }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const min = 330 + n * 15;
  const time = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
  return (
    <Cold
      look="fourhours"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.now, sum: usd(PATH[n]), ink: PATH[n] < 4800 ? "down" : PATH[n] > 4800 ? "up" : undefined }]} />
          <svg viewBox="0 0 620 310" preserveAspectRatio="none" role="img" aria-label={w.alt} className="plot">
            <path d={`M0 ${py(4800)}H620`} stroke="#5b6076" strokeWidth={2} strokeDasharray="7 6" vectorEffect="non-scaling-stroke" />
            <polyline points={way(n)} fill="none" stroke="#f6f1e8" strokeWidth={4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      }
    >
      <Pull
        name={w.hand}
        show={time}
        say={`${time}. ${usd(PATH[n])}`}
        min={0}
        max={16}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === 16) setDone(true);
        }}
      />
    </Cold>
  );
}

export function DayBefore({ w }: { w: StormWords["knock"] }) {
  const [k, setK] = useState<number>();
  const n = k ? 48 : 96;
  return (
    <figure className="daybefore side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.restless, sum: k === undefined ? "?" : fill(w.of, { n }), ink: "gold" }, { name: w.quiet, sum: k === undefined ? "?" : 100 - n }]} />
      </div>
      <svg viewBox="0 0 400 200" role="img" aria-label={w.alt}>
        {Array.from({ length: 100 }, (_, i) => {
          const [x, y, lit] = [(i % 20) * 20 + 10, Math.floor(i / 20) * 40 + 20, k !== undefined && i < n];
          return <path key={i} d={lit ? `M${x - 6} ${y}l4 -14l4 28l4 -20` : `M${x - 6} ${y}h12`} fill="none" stroke={lit ? "var(--gold)" : "#6b7088"} strokeWidth={2.5} strokeLinejoin="round" />;
        })}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const SIX = [0.9, 1.25, 0.7, 1.1, 1.45, 1];
export function SixCandles({ w }: { w: StormWords["look"] }) {
  const [m, setM] = useState(0.8);
  const n = SIX.filter((s) => s * m > 1.05).length;
  const wild = n > 3;
  return (
    <figure className="sixcandles side">
      <Verdict big={wild ? w.restless : w.quiet} ink={wild ? "down" : "gold"}>
        {fill(w.count, { n })}
      </Verdict>
      <svg viewBox="0 0 400 250" role="img" aria-label={w.alt}>
        <rect width={400} y={90} height={70} fill="var(--gold)" fillOpacity={0.14} />
        <path d="M0 90H400M0 160H400" stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" />
        <text x={6} y={82} fill="var(--gold)" fontSize={17} fontWeight={700}>
          {w.usual}
        </text>
        <Bars of={SIX.map((s, i) => { const h = s * m * 35; return { open: i % 2 ? h * 0.6 : -h * 0.6, close: i % 2 ? -h * 0.6 : h * 0.6, high: h, low: -h }; })} x={(i) => 90 + i * 54} y={(p) => 125 - p} w={24} wick={3} />
      </svg>
      <Pull name={w.hand} say={`${wild ? w.restless : w.quiet}. ${fill(w.count, { n })}`} min={0.5} max={2.3} step={0.1} value={m} on={setM} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function FirstBuyer({ w }: { w: StormWords["stop"] }) {
  const [d, setD] = useState(3);
  const y = (n: number) => 20 + n * 22;
  return (
    <figure className="firstbuyer side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.planned, sum: "−₹660" }, { name: w.got, sum: `−${inr(20_000 * (d / 100) + 60)}`, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 400 260" role="img" aria-label={w.alt}>
        <path d={`M0 ${y(0)}H150V${y(d)}`} fill="none" stroke="#f6f1e8" strokeWidth={4} />
        <path d={`M120 ${y(3)}H400`} stroke="var(--gold)" strokeWidth={3} strokeDasharray="8 6" />
        <text x={396} y={y(3) - 8} textAnchor="end" fill="var(--gold)" fontSize={18} fontWeight={700}>
          Stop −3%
        </text>
        {d > 3 && <rect x={150} y={y(3)} width={250} height={y(d) - y(3)} fill="var(--down)" fillOpacity={0.16} />}
        <circle cx={150} cy={y(d)} r={10} fill="var(--down)" />
        {d > 3 && (
          <text x={172} y={y(d) - 6} fill="#f6f1e8" fontSize={18} fontWeight={700}>
            {w.hand}
          </text>
        )}
      </svg>
      <Pull name={w.hand} show={fill(w.under, { n: d })} say={`${fill(w.under, { n: d })}. ${w.got} ${inr(20_000 * (d / 100) + 60)}`} min={3} max={10} step={1} value={d} on={setD} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// Where each person leaves: a step on the path. The one with 5x leverage goes shortly before the bottom.
const LEAVES = [2.36, 8, 7.6, 16];
const priceAt = (s: number) => PATH[Math.floor(s)] + (PATH[Math.min(Math.floor(s) + 1, 16)] - PATH[Math.floor(s)]) * (s % 1);
export function FourPeople({ w }: { w: StormWords["four"] }) {
  const [k, setK] = useState(0);
  const at = LEAVES[k];
  return (
    <figure className="fourpeople side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k < 3 ? "down" : "gold"}>
        {w.says[k]}
      </Verdict>
      <svg viewBox="0 0 620 310" role="img" aria-label={w.alt}>
        <path d={`M0 ${py(4800)}H620`} stroke="#5b6076" strokeWidth={2} strokeDasharray="7 6" />
        <polyline points={way(16)} fill="none" stroke="#5b6076" strokeWidth={4} strokeLinejoin="round" />
        <polyline points={`${way(Math.floor(at))} ${10 + at * 37.5},${py(priceAt(at))}`} fill="none" stroke={k < 3 ? "var(--down)" : "var(--gold)"} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={10 + at * 37.5} cy={py(priceAt(at))} r={11} fill="#f6f1e8" />
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Evening({ w }: { w: StormWords["clock"] }) {
  const [k, setK] = useState(0);
  // The evening runs from 5 pm to 1 am, eight hours.
  const at = [[1, 6.5], [2, 7.5]][k];
  return (
    <figure className="evening side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <dl className="when num" aria-live="polite">
        {w.rows.map((r, i) => (
          <div key={r}>
            <dt>{r}</dt>
            <dd>{w.times[k][i]}</dd>
          </div>
        ))}
      </dl>
      <svg viewBox="0 0 400 150" role="img" aria-label={w.alt}>
        <path d="M10 100H390" stroke="#a9adbd" strokeWidth={2} />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i}>
            <path d={`M${10 + i * 47.5} 100v10`} stroke="#a9adbd" strokeWidth={2} />
            <text x={10 + i * 47.5} y={134} textAnchor="middle" fill="#a9adbd" fontSize={17}>
              {((i + 4) % 12) + 1}
            </text>
          </g>
        ))}
        {at.map((h, i) => (
          <path key={i} d={`M${10 + h * 47.5 - 20} 100l8 -26l8 48l8 -92l8 84l8 -34l6 20`} fill="none" stroke="var(--gold)" strokeWidth={3} strokeLinejoin="round" />
        ))}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const RUMOUR = walkThrough([100, 101, 100, 108, 113, 111, 119, 121, 112, 106], 4, 18);
export function TwoTraps({ w }: { w: StormWords["traps"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="twotraps side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      {k ? (
        <svg viewBox="0 0 460 200" role="img" aria-label={w.alts[1]}>
          {Array.from({ length: 184 }, (_, i) => (
            <rect key={i} x={(i % 23) * 20 + 3} y={Math.floor(i / 23) * 25 + 3} width={14} height={19} fill={i < 105 ? "var(--up)" : "none"} fillOpacity={0.7} stroke={i < 105 ? "var(--up)" : "#5b6076"} />
          ))}
        </svg>
      ) : (
        <div className="lined">
          <Plot of={RUMOUR} alt={w.alts[0]} front={({ x }) => [9, 28].map((i) => <Rule key={i} d={`M${x(i)} 0V320`} dashed />)} />
          {w.marks.map((m, i) => (
            <span key={m} data-ink="gold" style={{ left: `${i ? 81 : 28}%`, bottom: 0 }}>
              {m}
            </span>
          ))}
        </div>
      )}
      <p className="note">{w.tags[k]}</p>
      <div aria-live="polite">
        <End end={w.ends[k]} why={w.whys[k]} />
      </div>
    </figure>
  );
}
