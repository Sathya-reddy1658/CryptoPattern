"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { FrameWords } from "@/lib/ui/stories/frames";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, scaleY } from "./bars";
import { End, inr, Pull, Sums } from "./hands";

/** Fourteen days in candles of 4 hours. The whole way rises, its last twelve hours fall. */
const ALL = walkThrough([100, 104.2, 101.6, 108, 105.4, 112.4, 109.6, 117, 114.2, 121.6, 118.8, 126.4, 123.4, 119.8], 6, 12).concat(walkThrough([119.8, 127.4, 122.6], 3, 3)).slice(-84);

/** The opening: pull back until the falling chart rises. */
export function Zoom({ w, name }: { w: FrameWords["zoom"]; name: string }) {
  const [n, setN] = useState(3);
  const [done, setDone] = useState(false);
  const seen = ALL.slice(-n);
  const low = Math.min(...seen.map((c) => c.low));
  const high = Math.max(...seen.map((c) => c.high));
  const pad = (high - low) * 0.06;
  const y = scaleY(low - pad, high + pad, 320);
  const step = 616 / n;
  const up = seen[n - 1].close > seen[0].open;
  const span = n < 12 ? fill(w.hours, { n: n * 4 }) : fill(w.days, { n: Math.round(n / 6) });
  return (
    <section className="open zoom" id="top" data-stage={done ? "asked" : "wait"}>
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
      <div className="shell zoom-mid">
        <Sums rows={[{ name: w.shows, sum: span }, { name: " ", sum: up ? w.up : w.down, ink: up ? "up" : "down" }]} />
        <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          <Bars of={seen} x={(i) => 2 + (i + 0.5) * step} y={y} w={Math.min(70, step * 0.62)} wick={Math.min(4, Math.max(1.3, step * 0.1))} />
        </svg>
      </div>
      <div className="open-hand shell">
        <div className="needs-hand">
          <Pull
            name={w.hand}
            say={`${span}: ${up ? w.up : w.down}`}
            min={3}
            max={84}
            step={1}
            value={n}
            on={(v) => {
              setN(v);
              if (v >= 80) setDone(true);
            }}
          />
        </div>
        {done && (
          <a href="#what" className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** A normal candle, true to size in both timeframes. `range` is its move in percent. */
export function Cost({ w, range, cost }: { w: FrameWords["cost"]; range: [number, number]; cost: number }) {
  const [k, setK] = useState(0);
  const tall = (range[k] / range[0]) * 320;
  const red = (cost / range[0]) * 320;
  return (
    <figure className="cost side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Sums rows={[{ name: w.move, sum: `${range[k].toFixed(1)}%` }, { name: w.eats, sum: w.parts[k], ink: "down" }]} />
      </div>
      <svg viewBox="0 0 400 340" role="img" aria-label={w.alt}>
        <path d="M0 330H400" stroke="#fff" strokeOpacity={0.4} strokeWidth={2} />
        <rect x={130} y={330 - 320} width={140} height={320} fill="none" stroke="#fff" strokeOpacity={0.2} strokeDasharray="5 6" />
        <rect x={130} y={10} width={140} height={320} fill="var(--up)" className="cost-body" style={{ transform: `scaleY(${tall / 320})` }} />
        <rect x={130} y={330 - red} width={140} height={red} fill="var(--down)" />
        <text x={286} y={330 - red / 2 + 9} fill="var(--down-text)">0.30%</text>
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Bill({ w }: { w: FrameWords["bill"] }) {
  const [n, setN] = useState(1);
  const sum = n * 90 * 20;
  return (
    <figure className="bill">
      <p className="next-set">{w.set}</p>
      <Sums rows={[{ name: w.sum, sum: `−${inr(sum)}`, note: `${+((sum / 30_000) * 100).toFixed(1)}% ${w.share}`, ink: "down" }]} />
      <div className="bill-bar" role="img" aria-label={w.alt}>
        <i style={{ transform: `scaleX(${sum / 30_000})` }} />
      </div>
      <Pull name={w.hand} show={String(n)} say={`${n}. ${w.sum} −${inr(sum)}`} min={1} max={10} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Day({ w }: { w: FrameWords["day"] }) {
  const [k, setK] = useState(0);
  const times = [[5.5], [1.5, 5.5, 9.5, 13.5, 17.5, 21.5], []][k];
  const say = (h: number) => `${Math.floor(h) % 12 || 12}:30`;
  return (
    <figure className="yourday">
      <div className="picks picks-words" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div className="named" aria-live="polite">
        <b>{w.charts[k]}</b>
        <span>{w.says[k]}</span>
      </div>
      <p className="yourday-name">{times.length ? w.closes : " "}</p>
      <div className="yourday-line num" role="img" aria-label={w.alt}>
        <i className="yourday-night" />
        {times.map((h) => (
          <b key={h} style={{ left: `${(h / 24) * 100}%` }}>
            {say(h)}
          </b>
        ))}
        <span>12 am</span>
        <span>12 pm</span>
        <span>12 am</span>
      </div>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Five charts fall. The sixth happens to rise. */
const MINI = [[100, 92, 95, 84, 87, 76], [100, 95, 97, 88, 91, 80], [100, 103, 94, 96, 86, 82], [96, 100, 90, 93, 85, 83], [92, 96, 100, 90, 92, 82], [80, 84, 82, 91, 89, 100]].map((p, i) => walkThrough(p, 3, 4 + i));
export function More({ w }: { w: FrameWords["more"] }) {
  const [n, setN] = useState(1);
  const y = scaleY(73, 106, 120, 6);
  return (
    <figure className="more">
      <ol aria-label={w.alt} aria-live="polite">
        {w.names.map((name, i) => (
          <li key={name} data-on={i < n} data-yes={i === 5}>
            <p>
              {name} <b>{i < n ? (i === 5 ? w.yes : w.no) : ""}</b>
            </p>
            <svg viewBox="0 0 200 120" aria-hidden>
              {i < n && <Bars of={MINI[i]} x={(k) => 10 + k * 12.8} y={y} w={8} wick={1.6} />}
            </svg>
          </li>
        ))}
      </ol>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 6 ? 1 : n + 1)}>
        {n === 6 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const COUNTS = [14, 84, 4032];
export function Nerves({ w, sets }: { w: FrameWords["ask"]; sets: [Ohlc[], Ohlc[]] }) {
  const [k, setK] = useState(0);
  const of = sets[Math.min(k, 1)];
  const y = scaleY(Math.min(...sets[1].map((c) => c.low)), Math.max(...sets[1].map((c) => c.high)), 320);
  const step = 620 / of.length;
  // In 5-minute candles the chart is one solid band: every step from low to high is filled.
  const band = sets[1].map((c, i) => `${i ? "L" : "M"}${(i + 0.5) * (620 / 84)} ${y(c.high)}`).join("") + [...sets[1]].reverse().map((c, i) => `L${(83.5 - i) * (620 / 84)} ${y(c.low)}`).join("") + "Z";
  return (
    <figure className="nerves">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Sums rows={[{ name: w.count, sum: COUNTS[k].toLocaleString("en-IN"), ink: k === 2 ? "down" : "gold" }]} />
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        {k === 2 ? <path d={band} fill="#ece7dc" fillOpacity={0.75} /> : <Bars of={of} x={(i) => (i + 0.5) * step} y={y} w={step * 0.62} wick={k ? 1.3 : 3} />}
      </svg>
      <p className="note">{k === 2 ? w.small : w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
