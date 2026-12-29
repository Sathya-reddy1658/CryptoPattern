"use client";

import { useEffect, useState } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import type { SetupWords } from "@/lib/ui/stories/setup";
import { walkThrough } from "@/lib/ui/walk";
import { averageOf, Bars, lineOf, scaleY } from "./bars";
import { End, inr, Pull, signed, Sums } from "./hands";
import { takeFocus } from "./use-hold";

/** Four hours of one candle, minute 0 to 240. It opens at 97.4, stands at 101 at 8:50 pm (minute 200) and closes at 98.98, 2% lower. */
const evening = [97.4, 97, 97.8, 98.3, 98, 98.9, 99.4, 99.2, 100.1, 100.6, 101, 101.2, 98.98];
const priceAt = (minute: number) => {
  const at = Math.min(11.999, minute / 20);
  const i = Math.floor(at);
  return evening[i] + (evening[i + 1] - evening[i]) * (at - i);
};
const candleAt = (minute: number) => {
  const seen = [...evening.slice(0, Math.floor(minute / 20) + 1), priceAt(minute)];
  return { open: evening[0], high: Math.max(...seen), low: Math.min(...seen), close: priceAt(minute) };
};
const past = walkThrough([95, 98.6, 96.6, 99.3, 97, 98.8, 96.2, 97.4], 3, 3);
const hhmm = (minute: number) => {
  const all = 17 * 60 + 30 + minute;
  return `${Math.floor(all / 60) - 12}:${String(all % 60).padStart(2, "0")} pm`;
};
const y = scaleY(94, 102.6, 300);

function Evening({ minute, line, alt }: { minute: number; line: string; alt: string }) {
  return (
    <svg viewBox="0 0 620 300" role="img" aria-label={alt} className="evening">
      <Bars of={past} x={(i) => 14 + i * 24} y={y} w={14} wick={2} />
      <path d={`M0 ${y(100)}H620`} stroke="var(--gold)" strokeWidth={2.5} strokeDasharray="7 6" />
      <text x={4} y={y(100) - 12} fill="var(--gold)">{line}</text>
      <Bars of={[candleAt(minute)]} x={() => 536} y={y} w={44} wick={4} />
    </svg>
  );
}

/** The opening: a perfect candle that is not finished. */
export function Live({ w, name }: { w: SetupWords["live"]; name: string }) {
  const [did, setDid] = useState<0 | 1 | null>(null);
  const [minute, setMinute] = useState(200);
  const over = minute >= 240;
  useEffect(() => {
    if (did === null) return;
    const still = !motionAllowed();
    let frame = 0;
    let start = 0;
    const tick = (t: number) => {
      start ||= t;
      const m = still ? 240 : Math.min(240, 200 + Math.floor((t - start) / 90));
      setMinute(m);
      if (m < 240) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [did]);
  return (
    <section className="open live" id="top" data-stage={over ? "asked" : did === null ? "wait" : "run"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end[did ?? 0]}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="live-chart">
        <b className="live-clock num">{hhmm(minute)}</b>
        <Evening minute={minute} line={w.line} alt={w.alt} />
      </div>
      <div className="open-hand shell">
        {over || did !== null ? (
          <>
            <p className="open-cash">
              {w.cash} <b className="num" data-loss={over && did === 0 ? true : undefined}>{over && did === 0 ? "−₹345" : "₹0"}</b>
            </p>
            {over && (
              <a href="#what" ref={takeFocus} className="hold hold-done">
                {w.go} <span aria-hidden>↓</span>
              </a>
            )}
          </>
        ) : (
          <div className="duo needs-hand">
            <button type="button" onClick={() => setDid(0)}>
              {w.buy}
            </button>
            <button type="button" onClick={() => setDid(1)}>
              {w.wait}
            </button>
          </div>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

const busy = walkThrough([52, 74, 60, 84, 66, 46, 58, 40, 62, 78, 70, 92], 6, 21);
const by = scaleY(28, 104, 300);
const bx = (i: number) => 4 + i * 9.3;
/** Nine sums out of the same closes: five averages and two pairs of bands. */
const nine = [[4, 0], [8, 0], [8, 13], [8, -13], [12, 0], [16, 0], [16, 19], [16, -19], [22, 0]].map(([n, shift]) => ({ shift, d: lineOf(averageOf(busy, n).map((v) => by(v + shift)), (i) => bx(i + n - 1) + 3) }));

export function Noodles({ w }: { w: SetupWords["noodles"] }) {
  const [n, setN] = useState(9);
  return (
    <figure className="noodles">
      <svg viewBox="0 0 620 300" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <g opacity={1 - n * 0.055}>
          <Bars of={busy} x={bx} y={by} w={6.4} wick={1.3} />
        </g>
        {nine.slice(0, n).map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke={l.shift ? "#a9b6f0" : i % 2 ? "#ffc53d" : "#ece7dc"} strokeWidth={2.4} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <Pull name={w.hand} show={String(n)} say={`${w.hand}: ${n}`} max={9} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const vol = busy.map((c, i) => 12 + Math.abs(c.close - c.open) * 7 + ((i * 37) % 11));

export function Seven({ w }: { w: SetupWords["seven"] }) {
  const [n, setN] = useState(0);
  return (
    <figure className="seven">
      <div className="seven-screen num">
        <p className="seven-top">
          <b data-on={n >= 1}>BTC/USDT</b>
          <small data-on={n >= 1}>{w.exchange}</small>
          <span data-on={n >= 3}>1D</span>
          <span data-on={n >= 3}>4H</span>
        </p>
        <svg viewBox="0 0 620 360" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          {n === 1 && <path d={lineOf(busy.map((c) => by(c.close)), (i) => bx(i) + 3)} fill="none" stroke="#ece7dc" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />}
          {n >= 2 && <Bars of={busy} x={bx} y={by} w={6.4} wick={1.3} />}
          {n >= 4 && <path d={vol.map((v, i) => `M${bx(i)} 360v${-Math.min(66, v)}h6.4v66Z`).join("")} fill="#7d8296" />}
          {n >= 5 && <path d={lineOf(averageOf(busy, 20).map(by), (i) => bx(i + 19) + 3)} fill="none" stroke="var(--gold)" strokeWidth={3} vectorEffect="non-scaling-stroke" />}
        </svg>
        <p className="seven-foot">
          <span data-on={n >= 7}>✓ {w.saved}</span>
          <span data-on={n >= 6}>UTC+5:30</span>
        </p>
      </div>
      <ol className="seven-dots" aria-hidden>
        {w.steps.map((s, i) => (
          <li key={s[0]} data-on={i < n} />
        ))}
      </ol>
      <div className="seven-say" aria-live="polite">
        <b>{n ? `${n}. ${w.steps[n - 1][0]}` : w.empty}</b>
        <span>{n ? w.steps[n - 1][1] : ""}</span>
      </div>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 7 ? 0 : n + 1)}>
        {n === 7 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} />
    </figure>
  );
}

export function Clock({ w, line }: { w: SetupWords["clock"]; line: string }) {
  const [minute, setMinute] = useState(0);
  const [zone, setZone] = useState(0);
  const done = minute === 240;
  const all = 12 * 60 + minute;
  const shown = zone ? `${String(Math.floor(all / 60)).padStart(2, "0")}:${String(all % 60).padStart(2, "0")} UTC` : hhmm(minute);
  return (
    <figure className="clock side">
      <Sums rows={[{ name: w.states[done ? 1 : 0], sum: shown, ink: done ? "gold" : undefined }]} />
      <Evening minute={minute} line={line} alt={w.alt} />
      <Pull name={w.hand} show={shown} say={`${shown}. ${w.states[done ? 1 : 0]}`} max={240} step={10} value={minute} on={setMinute} />
      <div>
        <p className="clock-zone">{w.zone}</p>
        <div className="picks" role="group" aria-label={w.zone}>
          {w.zones.map((z, i) => (
            <button key={z} type="button" aria-pressed={zone === i} onClick={() => setZone(i)}>
              {z}
            </button>
          ))}
        </div>
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Two doublings. `t` moves the ruler from points to percent. */
export function Scale({ w }: { w: SetupWords["scale"] }) {
  const [t, setT] = useState(0);
  const at = (p: number) => 330 - 300 * ((1 - t) * (p / 100) + t * (Math.log(p / 8) / Math.log(100 / 8)));
  return (
    <figure className="scale side">
      <p className="say">{t < 0.5 ? w.names[0] : w.names[1]}</p>
      <svg viewBox="0 0 620 360" role="img" aria-label={w.alt}>
        {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((p) => (
          <path key={p} d={`M0 ${at(p)}H620`} stroke="#fff" strokeOpacity={0.13} />
        ))}
        {[[10, 20], [50, 100]].map(([a, b], i) => (
          <g key={a}>
            <path d={`M${40 + i * 310} ${at(a)}L${190 + i * 310} ${at(b)}V${at(a)}Z`} fill={i ? "var(--gold)" : "var(--up)"} fillOpacity={0.2} />
            <path d={`M${40 + i * 310} ${at(a)}L${190 + i * 310} ${at(b)}`} stroke={i ? "var(--gold)" : "var(--up)"} strokeWidth={6} />
            <text x={204 + i * 310} y={(at(a) + at(b)) / 2 + 8} fill={i ? "var(--gold)" : "var(--up)"}>2×</text>
          </g>
        ))}
      </svg>
      <ul className="scale-names num">
        {w.rises.map((r) => (
          <li key={r}>
            {r}: <b>{w.twice}</b>
          </li>
        ))}
      </ul>
      <Pull name={w.hand} say={t < 0.5 ? w.names[0] : w.names[1]} value={t} on={setT} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Early({ w }: { w: SetupWords["early"] }) {
  const [pct, setPct] = useState(0);
  const loss = 150 * pct;
  return (
    <figure className="early">
      <dl className="num">
        <div>
          <dt>{w.loss}</dt>
          <dd>{signed(-loss)}</dd>
        </div>
        <div>
          <dt>{w.cost}</dt>
          <dd>−₹45</dd>
        </div>
        <div data-ink="down">
          <dt>{w.total}</dt>
          <dd>−{inr(loss + 45)}</dd>
        </div>
      </dl>
      <div>
        <Pull name={w.hand} show={`${pct}%`} say={`${pct}%. ${w.total} −${inr(loss + 45)}`} max={4} step={0.5} value={pct} on={setPct} />
        <p className="note">{w.tag}</p>
        <End end={w.end} why={w.why} />
      </div>
    </figure>
  );
}

/** A day in quarter hours, 6 am to 6 am. The line at 103 is touched once, at night. */
const day = walkThrough([100, 101.3, 99.6, 100.8, 98.9, 100.2, 101.6, 103.1, 101.8], 12, 14).map((c) => Math.min(c.close, 103.1));
const RING = day.findIndex((p) => p >= 103) + 1;

export function Alert({ w }: { w: SetupWords["alert"] }) {
  const [n, setN] = useState(0);
  const ay = scaleY(98, 104, 260);
  const rang = n >= RING;
  const h = (6 + n / 4) % 24;
  const time = `${Math.floor(h) % 12 || 12}:${String((n % 4) * 15).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  return (
    <figure className="alert">
      <div aria-live="polite">
        <Sums rows={[{ name: w.looks, sum: `${n}×` }, { name: w.rings, sum: `${rang ? 1 : 0}×`, ink: "gold" }]} />
      </div>
      <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <path d={`M0 ${ay(103)}H620`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="7 6" vectorEffect="non-scaling-stroke" />
        <path d={lineOf([100, ...day].map(ay), (i) => i * 6.45)} fill="none" stroke="#fff" strokeOpacity={0.18} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <path d={lineOf([100, ...day.slice(0, n)].map(ay), (i) => i * 6.45)} fill="none" stroke="#ece7dc" strokeWidth={3} vectorEffect="non-scaling-stroke" />
        {rang && <path d={`M${RING * 6.45} ${ay(103)}V0`} stroke="var(--gold)" strokeWidth={4} vectorEffect="non-scaling-stroke" />}
      </svg>
      <Pull name={w.hand} show={time} say={`${time}. ${w.looks} ${n}. ${w.rings} ${rang ? 1 : 0}`} max={96} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
