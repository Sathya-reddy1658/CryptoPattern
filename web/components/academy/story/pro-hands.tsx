"use client";

import { useState } from "react";
import type { ProWords } from "@/lib/ui/stories/pro";
import { walkThrough } from "@/lib/ui/walk";
import { Plot, Rule } from "./bars";
import { Cold, Picks } from "./cold";
import { inr, Pull, signed, Sums } from "./hands";

type P<K extends keyof ProWords> = { w: ProWords[K]; name: string };

const FLAT = walkThrough([100, 100.7, 99.5, 100.4, 99.7, 100], 6, 11);
export function Rent({ w, name }: P<"rent">) {
  const [d, setD] = useState(0);
  const [done, setDone] = useState(false);
  const left = Math.round((10_000 - (d * 1000) / 30) / 10) * 10;
  return (
    <Cold
      look="rent"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.coin, sum: "₹10,000" }, { name: w.you, sum: inr(left), ink: d ? "down" : "gold" }]} />
          <Plot
            of={FLAT}
            n={Math.max(1, d)}
            y={(p) => 90 - (p - 100) * 40}
            alt={w.alt}
            front={({ x }) => <path d={`M0 190${Array.from({ length: d }, (_, i) => `H${x(i)}V${190 + (i + 1) * 3.4}`).join("")}`} fill="none" stroke="var(--down)" strokeWidth={4} vectorEffect="non-scaling-stroke" />}
          />
        </>
      }
    >
      <Pull
        name={w.hand}
        show={`${d} / 30`}
        say={`${w.hand} ${d}. ${w.you} ${inr(left)}`}
        min={0}
        max={30}
        step={1}
        value={d}
        on={(v) => {
          setD(v);
          if (v === 30) setDone(true);
        }}
      />
    </Cold>
  );
}

const RALLY = walkThrough([100, 98, 104, 103, 112, 110, 121], 4, 8);
export function Twins({ w, name }: P<"twins">) {
  const [n, setN] = useState(5);
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="protwins"
      name={name}
      done={done}
      w={w}
      art={
        <div className="twins" role="group" aria-label={w.alt}>
          {w.names.map((t, i) => (
            <div key={t}>
              <Plot of={RALLY} n={n} alt="" />
              <p>
                <b data-ink={i ? "down" : "up"}>{done ? t : "?"}</b>
              </p>
            </div>
          ))}
        </div>
      }
    >
      <Pull
        name={w.hand}
        say={`${n} / ${RALLY.length}`}
        min={5}
        max={RALLY.length}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === RALLY.length) setDone(true);
        }}
      />
    </Cold>
  );
}

const BUYERS = [26, 18, 34, 330, 22, 30, 16];
export function Wall({ w, name }: P<"wall">) {
  const [gone, setGone] = useState(false);
  return (
    <Cold
      look="wall"
      name={name}
      done={gone}
      w={w}
      art={
        <svg viewBox="0 0 400 250" role="img" aria-label={w.alt} className="wall-book">
          <path d="M0 34H400" stroke="#f6f1e8" strokeWidth={3} />
          <text x={396} y={24} textAnchor="end" fill="#f6f1e8" fontSize={18} fontWeight={700}>
            {w.price}
          </text>
          {BUYERS.map((b, i) => (
            <g key={i} className={b > 100 ? "big" : undefined} data-gone={gone}>
              <rect x={1} y={50 + i * 28} width={b} height={20} fill="var(--up)" fillOpacity={b > 100 ? 0.34 : 0.2} stroke="var(--up)" strokeWidth={1.5} />
            </g>
          ))}
          <text x={396} y={244} textAnchor="end" fill="#a9adbd" fontSize={16}>
            {w.orders}
          </text>
        </svg>
      }
    >
      <button type="button" className="hold" onClick={() => setGone(true)}>
        {w.hand}
      </button>
    </Cold>
  );
}

const CALM = walkThrough([100, 101, 100, 101.5, 100.5, 101], 4, 5);
export function Wild({ w, name }: P<"wild">) {
  const [m, setM] = useState(0);
  const [done, setDone] = useState(false);
  const open = CALM[CALM.length - 1].close;
  const close = open * (1 - m / 100);
  return (
    <Cold
      look="wild"
      name={name}
      done={done}
      w={w}
      art={<Plot of={[...CALM, { open, close, high: open + 0.3, low: close - (m ? 0.5 : 0) }]} y={(p) => 20 + (103 - p) * 21} alt={w.alt} />}
    >
      <Pull
        name={w.hand}
        show={`${m} / 10`}
        say={`${m}. −${m}%`}
        min={0}
        max={10}
        step={1}
        value={m}
        on={(v) => {
          setM(v);
          if (v === 10) setDone(true);
        }}
      />
    </Cold>
  );
}

const CHARTS = [walkThrough([80, 88, 85, 97, 94, 108], 4, 12), walkThrough([100, 104, 99, 103, 99.5, 101.5], 4, 7), walkThrough([108, 104, 106, 99, 101, 94], 4, 9)];
export function ThreeAnswers({ w, name }: P<"three">) {
  const [k, setK] = useState<number>();
  const [seen, setSeen] = useState<number[]>([]);
  return (
    <Cold
      look="threeanswers"
      name={name}
      done={seen.length === 3}
      w={w}
      art={
        <>
          <p className="thought" aria-live="polite">
            {k === undefined ? w.none : w.says[k]}
          </p>
          <Plot of={CHARTS[k ?? 0]} n={k === undefined ? 0 : undefined} alt={w.alt} />
        </>
      }
    >
      <Picks
        name={w.set}
        of={w.picks}
        at={k}
        on={(i) => {
          setK(i);
          if (!seen.includes(i)) setSeen([...seen, i]);
        }}
      />
    </Cold>
  );
}

export function Half({ w, name }: P<"half">) {
  const [p, setP] = useState(110);
  const [done, setDone] = useState(false);
  const all = (p - 100) * 10;
  const sold = 50 + (p - 100) * 5;
  return (
    <Cold
      look="half"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.all, sum: signed(all) }, { name: w.sold, sum: signed(sold), ink: "gold" }]} />
          <svg viewBox="0 0 400 130" role="img" aria-label={w.alt} className="two-sums">
            {[all, sold].map((v, i) => (
              <rect key={i} x={2} y={8 + i * 62} width={Math.max(v * 1.3, 2)} height={46} fill={i ? "var(--gold)" : "#a9adbd"} fillOpacity={0.28} stroke={i ? "var(--gold)" : "#a9adbd"} strokeWidth={2} />
            ))}
          </svg>
        </>
      }
    >
      <Pull
        name={w.hand}
        show={`₹${p}`}
        say={`₹${p}. ${w.all} ${signed(all)}. ${w.sold} ${signed(sold)}`}
        min={100}
        max={130}
        step={1}
        value={p}
        on={(v) => {
          setP(v);
          if (v === 130) setDone(true);
        }}
      />
    </Cold>
  );
}

const WIN = walkThrough([100, 98, 104, 101, 109, 107, 118], 4, 16);
export function Apart({ w, name }: P<"apart">) {
  const [n, setN] = useState(0);
  return (
    <Cold
      look="apart"
      name={name}
      done={n === 3}
      w={w}
      art={
        <>
          <Plot of={WIN} alt={w.alt} front={({ x, y }) => <Rule d={`M${x(15)} ${y(WIN[15].close)}H620`} />} />
          <dl className="opened" aria-live="polite">
            {w.of.map(([a, b], i) => (
              <div key={a} data-on={i < n}>
                <dt>{a}</dt>
                <dd>{i < n ? b : "?"}</dd>
              </div>
            ))}
          </dl>
        </>
      }
    >
      <button type="button" className="hold" onClick={() => setN(n + 1)}>
        {w.hand}
      </button>
    </Cold>
  );
}

const SETUPS = [["Setup A", 1200], ["Setup B", 900], ["Setup C", -1450]] as const;
export function Sorted({ w, name }: P<"book">) {
  const [done, setDone] = useState(false);
  return (
    <Cold
      look="sorted"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.all, sum: "+₹650", ink: "gold" }]} />
          <dl className="setups num" data-on={done} aria-label={w.alt}>
            {SETUPS.map(([s, sum]) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd data-ink={sum < 0 ? "down" : undefined}>{done ? signed(sum) : "…"}</dd>
                <i style={{ transform: `scaleX(${done ? Math.abs(sum) / 1450 : 0})` }} data-ink={sum < 0 ? "down" : undefined} />
              </div>
            ))}
          </dl>
        </>
      }
    >
      <button type="button" className="hold" onClick={() => setDone(true)}>
        {w.hand}
      </button>
    </Cold>
  );
}
