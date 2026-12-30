"use client";

import { useState } from "react";
import { fill } from "@/lib/ui/fill";
import type { ProofWords } from "@/lib/ui/stories/proof";
import { walkThrough } from "@/lib/ui/walk";
import { Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { End, inr, Pull, signed, Sums } from "./hands";

/** Each pair of legs is one case: the price breaks out, then goes on or falls back. */
const WORKED = [0, 3, 6];
const OLD = walkThrough([100, 106, 101, 98, 99, 95, 97, 104, 99, 95, 97, 93, 95, 103, 98, 93, 96], 3, 31);
export function Skipped({ w, name }: { w: ProofWords["open"]; name: string }) {
  const [all, setAll] = useState(false);
  return (
    <Cold
      look="skipped"
      name={name}
      done={all}
      w={w}
      art={
        <Plot
          of={OLD}
          alt={w.alt}
          back={({ x }) =>
            Array.from({ length: 8 }, (_, i) => {
              const good = WORKED.includes(i);
              return (good || all) && <rect key={i} x={x(i * 6) - 5} width={x(6) - x(0) - 6} height={320} fill={good ? "var(--gold)" : "var(--down)"} fillOpacity={good ? 0.24 : 0.2} />;
            })
          }
        />
      }
    >
      <button type="button" className="hold" onClick={() => setAll(true)}>
        {w.hand}
      </button>
    </Cold>
  );
}

// Percent of the entry, so both languages keep their own prices.
const goes = [
  [...walkThrough([-3, -1, -4, -0.8, -3, -0.6], 2, 8), { open: -0.6, close: 0, high: 0.3, low: -1 }],
  [...walkThrough([-4, -0.9, -3, -1.2, -3.6, -0.7], 2, 12), { open: -0.7, close: 0, high: 0.4, low: -1.1 }],
];
export function CoverUp({ w, cases }: { w: ProofWords["hide"]; cases: ProofWords["cases"] }) {
  const [k, setK] = useState(0);
  const [at, setAt] = useState([4, 4]);
  const c = cases[k];
  const [up, down] = [(c.target / c.entry - 1) * 100, (c.stop / c.entry - 1) * 100];
  const of = [...goes[k], ...walkThrough(k ? [0, up * 0.35, down * 0.4, down] : [0, up * 0.4, down * 0.35, up], 3, 5)];
  const n = at[k];
  const signal = goes[k].length;
  const state = n < signal ? 0 : n < of.length ? 1 : 2 + k;
  return (
    <figure className="coverup side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <div className="tally num" aria-live="polite">
        <p>{[w.wait, w.write, w.won, w.lost][state]}</p>
        <dl>
          {[c.day, inr(c.entry), `₹${c.stop}`, `₹${c.target}`, w.results[k]].map((v, i) => (
            <div key={w.cols[i]}>
              <dt>{w.cols[i]}</dt>
              <dd data-ink={i === 4 && state > 1 ? (k ? "down" : "up") : undefined}>{state && (i < 4 || state > 1) ? v : "…"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Plot
        of={of}
        n={n}
        y={scaleY(Math.min(down, -4) - 1, up + 1, 320)}
        alt={w.alt}
        back={({ y }) => <Rule d={`M0 ${y(-0.4)}H620`} />}
        front={({ x, y }) => (
          <>
            {state > 0 && <Rule d={`M${x(signal - 1)} ${y(up)}H620`} ink="var(--up)" dashed />}
            {state > 0 && <Rule d={`M${x(signal - 1)} ${y(down)}H620`} ink="var(--down)" dashed />}
            {n < of.length && <rect x={x(n) - 8} width={620} height={320} fill="#1b1f2c" />}
          </>
        )}
      />
      <Pull name={w.hand} show={`${n} / ${of.length}`} say={[w.wait, w.write, w.won, w.lost][state]} min={4} max={of.length} step={1} value={n} on={(v) => setAt(at.map((a, i) => (i === k ? v : a)))} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function TallySheet({ w, cols, results, cases }: { w: ProofWords["tally"]; cols: string[]; results: string[]; cases: ProofWords["cases"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="tallysheet">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={w.big[k]} ink={k ? "down" : "gold"}>
        {w.says[k]}
      </Verdict>
      <table className="num">
        <thead>
          <tr>
            {["#", ...cols].map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cases.map((c, i) => (
            <tr key={c.day} data-gone={k === 1 && i === 1}>
              {[i + 1, c.day, `₹${c.entry}`, `₹${c.stop}`, `₹${c.target}`, results[i]].map((v, n) => (
                <td key={n}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function AfterCosts({ w, cost }: { w: ProofWords["sum"]; cost: number }) {
  const [wins, setWins] = useState(13);
  const [off, setOff] = useState(false);
  const before = wins * 300 - (30 - wins) * 200;
  const left = before - 30 * cost;
  return (
    <figure className="aftercosts side">
      <div aria-live="polite">
        <Sums rows={off ? [{ name: w.cost, sum: `−${inr(30 * cost)}` }, { name: w.left, sum: signed(left), ink: left > 0 ? "gold" : "down" }] : [{ name: w.before, sum: signed(before), ink: before > 0 ? "gold" : "down" }]} />
      </div>
      <svg viewBox="0 0 400 150" role="img" aria-label={w.alt}>
        {Array.from({ length: 30 }, (_, i) => {
          const won = i < wins;
          return <rect key={i} x={i * 13.3 + 2} y={won ? 15 : 78} width={9} height={won ? 60 : 40} fill={won ? "var(--up)" : "var(--down)"} fillOpacity={0.3} stroke={won ? "var(--up)" : "var(--down)"} strokeWidth={1.5} />;
        })}
        <path d="M0 76.5H400" stroke="#a9adbd" strokeWidth={2} />
        {off && Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${i * 13.3 + 2} 134h9`} stroke="var(--gold)" strokeWidth={4} />)}
      </svg>
      <button type="button" className="hold needs-hand" aria-pressed={off} onClick={() => setOff(!off)}>
        {off ? w.hide : w.show}
      </button>
      <Pull name={w.hand} show={String(wins)} say={`${wins}. ${off ? w.left : w.before} ${signed(off ? left : before)}`} min={9} max={18} step={1} value={wins} on={setWins} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const toss = () => Array.from({ length: 30 }, () => Math.random() < 0.5).filter(Boolean).length;
export function ThirtyTosses({ w }: { w: ProofWords["luck"] }) {
  const [of, setOf] = useState<number[]>([]);
  return (
    <figure className="thirty side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.last, sum: of.length ? fill(w.of, { n: of[of.length - 1] }) : "?", ink: "gold" }, { name: w.rounds, sum: of.length }]} />
        <p className="road-say">{of.length > 4 ? w.say : w.none}</p>
      </div>
      <svg viewBox="0 0 400 190" role="img" aria-label={w.alt}>
        <rect x={10 + 9.5 * 12.6} width={11 * 12.6} height={155} fill="var(--gold)" fillOpacity={0.12} />
        <path d="M4 155H396" stroke="#a9adbd" strokeWidth={2} />
        {[0, 10, 20, 30].map((n) => (
          <text key={n} x={10 + n * 12.6} y={180} textAnchor="middle" fill="#a9adbd" fontSize={18}>
            {n}
          </text>
        ))}
        {of.map((n, i) => {
          const under = of.slice(0, i).filter((v) => v === n).length;
          return <rect key={i} x={5 + n * 12.6} y={144 - under * 11} width={10} height={8} fill={i === of.length - 1 ? "#f6f1e8" : "var(--gold)"} />;
        })}
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setOf([...of.slice(-59), toss()])}>
        {w.hand}
      </button>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// Five lines of pure chance, on two stretches. The third is the luckiest on the first one only.
const LINES = [
  [[0, 8, 2, -6, 4, -3, 1], [0, -5, -12, -6, -14, -9, -16], [0, 10, 18, 15, 28, 34, 46], [0, -8, 3, 9, 2, 12, 7], [0, 4, -4, -9, -2, -12, -8]],
  [[0, -6, 4, 9, 3, 11, 14], [0, 5, -3, 6, 13, 8, 4], [0, 6, -2, 5, -5, 2, -3], [0, -7, -2, -11, -6, -14, -10], [0, 3, 9, 1, 7, -4, -15]],
];
export function Prettiest({ w }: { w: ProofWords["pretty"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="prettiest side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {w.says[k]}
      </p>
      <svg viewBox="0 0 400 230" role="img" aria-label={w.alt}>
        <path d="M0 165H400" stroke="#5b6076" strokeWidth={2} strokeDasharray="6 6" />
        {[0, 1, 3, 4, 2].map((i) => (
          <g key={i}>
            <polyline points={LINES[k][i].map((v, x) => `${x * 60},${165 - v * 3.1}`).join(" ")} fill="none" stroke={i === 2 ? "var(--gold)" : "#7d829a"} strokeWidth={i === 2 ? 5 : 2} strokeLinejoin="round" />
            {i === 2 && (
              <text x={369} y={171 - LINES[k][i][6] * 3.1} fill="var(--gold)" fontSize={21} fontWeight={800}>
                3
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Forward({ w }: { w: ProofWords["forward"] }) {
  const [k, setK] = useState(0);
  return (
    <figure className="forward side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <p className="road-say" aria-live="polite">
        {w.says[k]}
      </p>
      <svg viewBox="0 0 400 150" role="img" aria-label={w.alt}>
        <path d="M60 60H340" stroke="#5b6076" strokeWidth={3} />
        <path d={`M60 60H${60 + k * 140}`} stroke="var(--gold)" strokeWidth={5} />
        {w.marks.map((m, i) => (
          <g key={m}>
            <circle cx={60 + i * 140} cy={60} r={i === k ? 24 : 14} fill={i <= k ? "var(--gold)" : "#12141e"} fillOpacity={i <= k ? 0.3 : 1} stroke={i <= k ? "var(--gold)" : "#7d829a"} strokeWidth={3} />
            <text x={60 + i * 140} y={120} textAnchor="middle" fill={i === k ? "#f6f1e8" : "#a9adbd"} fontSize={22} fontWeight={750}>
              {m}
            </text>
          </g>
        ))}
      </svg>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
