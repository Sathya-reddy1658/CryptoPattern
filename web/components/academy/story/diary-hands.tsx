"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { DiaryTrade, DiaryWords } from "@/lib/ui/stories/diary";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

/** The ten trades as bars. With `marked`, the two off the plan are red; `gone` ones are only an outline. */
export const TenBars = ({ of, alt, marked, gone = () => false }: { of: DiaryTrade[]; alt: string; marked?: boolean; gone?: (t: DiaryTrade) => boolean }) => (
  <svg viewBox="0 0 400 200" role="img" aria-label={alt} className="tenbars">
    <path d="M0 92H400" stroke="#a9adbd" strokeWidth={2} />
    {of.map((t, i) => {
      const tall = Math.abs(t.made) * 0.14;
      const ink = marked && !t.plan ? "var(--down)" : t.made > 0 ? "var(--gold)" : "#8f94aa";
      const out = gone(t);
      return (
        <g key={i}>
          <rect x={i * 40 + 8} y={t.made > 0 ? 91 - tall : 93} width={24} height={tall} fill={ink} fillOpacity={out ? 0 : 0.4} stroke={ink} strokeWidth={2} strokeDasharray={out ? "4 4" : undefined} />
          <text x={i * 40 + 20} y={t.made > 0 ? 112 : 84} textAnchor="middle" fill="#a9adbd" fontSize={15}>
            {i + 1}
          </text>
        </g>
      );
    })}
  </svg>
);

export function OneWord({ w, trades, name }: { w: DiaryWords["open"]; trades: DiaryTrade[]; name: string }) {
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="oneword"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <TenBars of={trades} alt={w.alt} marked={done} />
          <ol className="felt" data-on={done}>
            {trades.map((t, i) => (
              <li key={i} data-hot={!t.plan}>
                {i + 1} {t.mood}
              </li>
            ))}
          </ol>
        </>
      }
    >
      <button type="button" className="hold" onClick={() => setDone(true)}>
        {w.hand}
      </button>
    </Cold>
  );
}

export function SixLines({ w }: { w: DiaryWords["six"] }) {
  const [n, setN] = useState(0);
  return (
    <figure className="sixlines" aria-label={w.alt}>
      <div className="page" aria-live="polite">
        {w.of.map(([name, text], i) => (
          <div key={name} data-on={i < n}>
            {i % 3 === 0 && <h3>{i ? w.after : w.before}</h3>}
            <p>
              <span>{name}</span>
              <b>{i < n ? text : ""}</b>
            </p>
          </div>
        ))}
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 6 ? 0 : n + 1)}>
        {n === 6 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function WhatIsR({ w }: { w: DiaryWords["r"] }) {
  const [risk, setRisk] = useState(300);
  const r = `+${(450 / risk).toFixed(2).replace(/0$/, "").replace(/\.0$/, "")}R`;
  return (
    <figure className="whatisr side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.made, sum: "+₹450" }, { name: w.in, sum: r, ink: "gold" }]} />
      </div>
      <svg viewBox="0 0 400 170" role="img" aria-label={w.alt}>
        <rect x={2} y={12} width={risk * 0.38} height={56} fill="var(--down)" fillOpacity={0.25} stroke="var(--down)" strokeWidth={2} />
        <rect x={2} y={96} width={450 * 0.38} height={56} fill="var(--gold)" fillOpacity={0.25} stroke="var(--gold)" strokeWidth={2} />
        {Array.from({ length: Math.floor(450 / risk) }, (_, i) => (
          <path key={i} d={`M${2 + (i + 1) * risk * 0.38} 86V162`} stroke="#f6f1e8" strokeWidth={3} />
        ))}
        <text x={14} y={47} fill="#f6f1e8" fontSize={20} fontWeight={750}>
          1R
        </text>
      </svg>
      <Pull name={w.hand} show={inr(risk)} say={`${inr(risk)}. ${r}`} min={150} max={1000} step={50} value={risk} on={setRisk} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const outs = [() => false, (t: DiaryTrade) => !t.plan, (t: DiaryTrade) => t.made < 0];
export function WholePage({ w, trades }: { w: DiaryWords["ten"]; trades: DiaryTrade[] }) {
  const [k, setK] = useState(0);
  const total = trades.filter((t) => !outs[k](t)).reduce((sum, t) => sum + t.made, 0);
  return (
    <figure className="wholepage">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div aria-live="polite">
        <Sums rows={[{ name: w.total, sum: signed(total), ink: total < 0 ? "down" : k === 1 ? "gold" : undefined }]} />
        <p className="road-say">{w.says[k]}</p>
      </div>
      <table className="num">
        <thead>
          <tr>
            {w.cols.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.map((t, i) => (
            <tr key={i} data-gone={outs[k](t)} data-hot={!t.plan}>
              <td>{i + 1}</td>
              <td>{signed(t.made)}</td>
              <td>{t.r}</td>
              <td>{t.plan ? w.yes : w.no}</td>
              <td>{t.mood}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OneFix({ w, trades }: { w: DiaryWords["fix"]; trades: DiaryTrade[] }) {
  const [k, setK] = useState<number>();
  return (
    <figure className="onefix side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={k === undefined ? "?" : w.big[k]} ink={k === 2 ? "gold" : k === undefined ? undefined : "down"}>
        {k === undefined ? "" : w.says[k]}
      </Verdict>
      <TenBars of={trades} alt={w.alt} marked gone={(t) => k === 2 && !t.plan} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OtherLuck({ w }: { w: DiaryWords["luck"] }) {
  const [n, setN] = useState(4);
  return (
    <figure className="otherluck side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.hand, sum: fill(w.of, { n }) }, { name: w.habit, sum: w.word, ink: "gold" }]} />
        <p className="road-say">{w.says[n < 4 ? 0 : n > 4 ? 2 : 1]}</p>
      </div>
      <svg viewBox="0 0 400 100" role="img" aria-label={w.alt}>
        {[3, 0, 8, 4, 1, 6, 2, 5, 7, 9].map((rank, i) => (
          <path key={i} d={rank < n ? `M${i * 40 + 20} 50V10` : `M${i * 40 + 20} 50V84`} stroke={rank < n ? "var(--gold)" : "#7d829a"} strokeWidth={12} />
        ))}
        <path d="M0 50H400" stroke="#a9adbd" strokeWidth={2} />
      </svg>
      <Pull name={w.hand} show={fill(w.of, { n })} say={fill(w.of, { n })} min={2} max={6} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function ThreeLies({ w, yes, no }: { w: DiaryWords["lies"]; yes: string; no: string }) {
  const [k, setK] = useState(0);
  return (
    <figure className="threelies side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {w.says[k]}
      </p>
      <svg viewBox="0 0 400 210" role="img" aria-label={w.alt}>
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 26 + i * 40;
          if (k === 0 && i === 2) return <rect key={i} x={6} y={y - 19} width={388} height={32} fill="var(--down)" fillOpacity={0.14} stroke="var(--down)" strokeWidth={2} strokeDasharray="7 6" />;
          // Written on the day, every line has its own slant. Written on Sunday, all look alike.
          const slant = k === 1 ? 0 : [3, -4, 2, 5, -3][i];
          return (
            <g key={i}>
              <path d={`M10 ${y + 12}H390`} stroke="#3a4056" strokeWidth={1.5} />
              <path d={`M20 ${y}q12 ${-9 - slant} 24 0t24 ${slant}t24 ${-slant}t24 0t24 ${slant}t24 ${-slant}${k === 1 || i % 2 ? "t24 0t24 0" : ""}`} fill="none" stroke={k === 1 ? "var(--down-text)" : "#c9ccd8"} strokeWidth={2.5} />
              {k === 2 && (
                <text x={390} y={y + 5} textAnchor="end" fill={i === 3 ? "var(--down-text)" : "#c9ccd8"} fontSize={19} fontWeight={750}>
                  {i === 3 ? `${yes} → ${no}` : yes}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <End end={w.end} />
    </figure>
  );
}
