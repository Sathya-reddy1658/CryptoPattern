"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import type { CrowdWords } from "@/lib/ui/stories/crowd";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, scaleY } from "./bars";
import { End, inr, Pull, Sums } from "./hands";
import { takeFocus, useHold } from "./use-hold";

const flat = walkThrough([60, 64, 61.4, 64.6, 62, 65], 2, 6);
const burst: Ohlc[] = [...flat, { open: 65, high: 83.4, low: 64.4, close: 82 }];
/** One dot is ₹20,000. The dots are spread evenly but without rows, and stand thicker near the ground. */
const crowd = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    x: +(5 + ((i * 0.754877 + 0.31) % 1) * 300).toFixed(1),
    y: +(234 - ((i * 0.569841 + 0.07) % 1) ** 1.5 * Math.min(222, 26 + n * 0.45)).toFixed(1),
  }));

/** The opening: twins in the dark, and a light behind them. */
export function Room({ w, name }: { w: CrowdWords["room"]; name: string }) {
  const [p, setP] = useState(0);
  const [done, setDone] = useState(false);
  const { hold } = useHold({ ms: 2200, onFrame: (x) => setP(Math.round(x * 40) / 40), onDone: () => { setP(1); setDone(true); } });
  const light = done ? 1 : p;
  const y = scaleY(56, 86, 240);
  return (
    <section className="open room" id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="room-two num" role="group" aria-label={w.alt}>
        {[[450, 9_000_000], [20, 400_000]].map(([people, sum], k) => (
          <div key={k}>
            <svg viewBox="0 0 310 240" aria-hidden>
              <g opacity={light} className="room-people">
                {crowd(people).map((c, i) => (
                  <circle key={i} cx={c.x} cy={c.y} r={2.7} fill="var(--gold)" fillOpacity={0.62} />
                ))}
              </g>
              <Bars of={burst} x={(i) => 16 + i * 27.6} y={y} w={17} wick={2.4} />
            </svg>
            <h3>{w.names[k]}</h3>
            <p className="open-after">
              {w.traded} <b>{inr(sum)}</b>
            </p>
          </div>
        ))}
      </div>
      <div className="open-hand shell">
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button {...hold} className="hold">
            <i aria-hidden />
            <span>{w.hold}</span>
          </button>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

const rise = walkThrough([40, 52, 49, 62, 59, 71, 68, 79], 2, 8);
const run: Ohlc[] = [...walkThrough([40, 50, 47.6, 58, 55.6, 66], 2, 4), { open: 66, high: 88, low: 65.4, close: 85.4 }];
/** Per picture: candles, and the height of every volume bar in percent. The last bar of the first two is the point. */
const PICTURES: { of: Ohlc[]; vol: number[] }[] = [
  { of: burst, vol: [30, 24, 33, 22, 28, 35, 25, 30, 22, 27, 98] },
  { of: burst, vol: [30, 24, 33, 22, 28, 35, 25, 30, 22, 27, 11] },
  { of: rise, vol: [92, 86, 78, 80, 70, 64, 60, 52, 47, 40, 34, 27, 22, 16] },
  { of: run, vol: [30, 28, 24, 33, 30, 26, 34, 30, 28, 36, 100] },
];
export function Habits({ w }: { w: CrowdWords["read"] }) {
  const [k, setK] = useState(0);
  const { of, vol } = PICTURES[k];
  const y = scaleY(k < 2 ? 57 : 37, k < 2 ? 85 : 90, 230);
  const step = 616 / of.length;
  const strong = (i: number) => k === 2 || i === of.length - 1;
  return (
    <figure className="habits side">
      <div className="named" aria-live="polite">
        <b>{w.names[k]}</b>
        <span>{w.says[k]}</span>
      </div>
      <svg viewBox="0 0 620 360" role="img" aria-label={w.alt}>
        <Bars of={of} x={(i) => (i + 0.5) * step} y={y} w={step * 0.6} wick={3} />
        {vol.map((v, i) => (
          <rect key={i} x={(i + 0.2) * step} y={250} width={step * 0.6} height={110} fill={strong(i) ? "var(--gold)" : "#565c70"} className="vol" style={{ transform: `scaleY(${v / 100})` }} />
        ))}
      </svg>
      <div className="picks picks-words" role="group" aria-label={w.set}>
        {w.names.map((n, i) => (
          <button key={n} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {n}
          </button>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Self({ w }: { w: CrowdWords["fake"] }) {
  const [n, setN] = useState(0);
  return (
    <figure className="self">
      <div aria-live="polite">
        <Sums rows={[{ name: w.volume, sum: inr(n * 100_000), ink: "gold" }, { name: w.owners, sum: 0, ink: "down" }]} />
      </div>
      <svg viewBox="0 0 620 200" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <path d="M0 199H620" stroke="#fff" strokeOpacity={0.35} />
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={i * 62 + 6} y={200 - (i + 1) * 18} width={50} height={(i + 1) * 18} fill="var(--gold)" />
        ))}
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 10 ? 0 : n + 1)}>
        {n === 10 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const OTHERS = [62, 48, 70, 55, 80, 58, 66, 74];
export function Young({ w }: { w: CrowdWords["half"] }) {
  const [m, setM] = useState(20);
  const last = Math.round((m / 240) * 72);
  return (
    <figure className="young">
      <p className="next-set">{w.set}</p>
      <svg viewBox="0 0 620 220" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        {[...OTHERS, last].map((v, i) => (
          <rect key={i} x={i * 69 + 6} y={220 - v * 2.5} width={56} height={v * 2.5} fill={i === OTHERS.length ? "var(--gold)" : "#565c70"} />
        ))}
      </svg>
      <Pull name={w.hand} show={String(m)} say={`${m} / 240`} min={20} max={240} step={20} value={m} on={setM} />
      <End end={w.end} why={w.why} />
      <p className="young-apps">{w.apps}</p>
      <div className="young-two num">
        {[["₹62,00,000", 100], ["₹18,00,000", 29]].map(([sum, part], i) => (
          <p key={sum}>
            {w.app[i]} <b>{sum}</b>
            <i style={{ transform: `scaleX(${Number(part) / 100})` }} />
          </p>
        ))}
      </div>
      <p className="note">{w.tag}</p>
    </figure>
  );
}

