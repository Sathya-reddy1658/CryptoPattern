"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import type { TrendWords } from "@/lib/ui/stories/trend";
import { walkThrough } from "@/lib/ui/walk";
import { averageOf, Bars, lineOf, scaleY } from "./bars";
import { End, inr, Pull, Sums } from "./hands";
import { takeFocus } from "./use-hold";

const fit = (of: Ohlc[], tall: number, room = 0.06) => {
  const [low, high] = [Math.min(...of.map((c) => c.low)), Math.max(...of.map((c) => c.high))];
  return scaleY(low - (high - low) * room, high + (high - low) * room, tall);
};

/** The opening: the same question twice, the second time with nothing at stake. */
export function Mood({ w, name, candles }: { w: TrendWords["mood"]; name: string; candles: Ohlc[] }) {
  const [said, setSaid] = useState<number[]>([]);
  const done = said.length === 2;
  const y = fit(candles, 320);
  const step = 616 / candles.length;
  return (
    <section className="open mood" id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now" aria-live="polite">
          <b>{w.set[Math.min(said.length, 1)]}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{done && said[0] === said[1] ? w.same : w.changed}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="shell">
        <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          <Bars of={candles} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
        </svg>
      </div>
      <div className="open-hand shell">
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <div className="duo needs-hand">
            {w.picks.map((p, i) => (
              <button key={p} type="button" onClick={() => setSaid([...said, i])}>
                {p}
              </button>
            ))}
          </div>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** The two checks, candle by candle. The first 19 candles only feed the average. */
export function Rule({ w, candles }: { w: TrendWords["rule"]; candles: Ohlc[] }) {
  const [n, setN] = useState(19);
  const line = averageOf(candles, 20);
  const [one, two] = [candles[n].close > line[n - 19], candles[n].close > candles[n - 10].close];
  const state = one && two ? "up" : one || two ? "neither" : "down";
  const y = fit(candles, 320);
  const step = 616 / candles.length;
  const x = (i: number) => 2 + (i + 0.5) * step;
  return (
    <figure className="rule side">
      <div className="verdict" aria-live="polite">
        <b data-ink={state === "neither" ? "gold" : state}>{w.names[state]}</b>
      </div>
      <ul className="lamps">
        {[[w.one, one], [w.two, two]].map(([q, on]) => (
          <li key={String(q)} data-on={on}>
            {q} <b>{on ? w.yes : w.no}</b>
          </li>
        ))}
      </ul>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <Bars of={candles.slice(0, n + 1)} x={x} y={y} w={step * 0.62} wick={1.8} />
        <path d={lineOf(line.slice(0, n - 18).map(y), (i) => x(i + 19))} fill="none" stroke="var(--gold)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
        <path d={`M${x(n - 10)} ${y(candles[n - 10].close)}H${x(n)}`} stroke="#a9b6f0" strokeWidth={2.5} strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
      </svg>
      <Pull name={w.hand} say={w.names[state]} min={19} max={candles.length - 1} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const INKS = ["var(--up)", "var(--down)", "#8b90a5"];
export function Piles({ w, names, parts }: { w: TrendWords["piles"]; names: string[]; parts: number[] }) {
  const [sorted, setSorted] = useState(false);
  // 389 has no common factor with 1,000, so every place is used once and the colours look mixed.
  const kind = (i: number) => (i < parts[0] ? 0 : i < parts[0] + parts[1] ? 1 : 2);
  const spot = (i: number) => (sorted ? i : (i * 389) % 1000);
  const draw = (k: number) => Array.from({ length: 1000 }, (_, i) => (kind(i) === k ? `M${Math.floor(spot(i) / 20) * 12 + 2} ${(spot(i) % 20) * 15 + 2}h7v10h-7Z` : "")).join("");
  return (
    <figure className="piles side">
      <div className="pile-sums num" data-on={sorted}>
        {names.map((n, k) => (
          <p key={n} style={{ color: INKS[k] }}>
            <b>{parts[k]}</b> {n}
          </p>
        ))}
      </div>
      <svg viewBox="0 0 600 300" role="img" aria-label={w.alt}>
        {INKS.map((ink, k) => (
          <path key={ink} d={draw(k)} fill={ink} />
        ))}
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setSorted(!sorted)}>
        {sorted ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** Out of 1,000 trades: worked, failed, and those that reached neither target nor stop. */
export function Friend({ w, coins }: { w: TrendWords["friend"]; coins: [number, number][] }) {
  const [k, setK] = useState(0);
  const [worked, failed] = coins[k];
  return (
    <figure className="friend">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div className="friend-bars num" role="group" aria-label={w.alt}>
        {[worked, failed, 1000 - worked - failed].map((v, i) => (
          <p key={w.names[i]}>
            {w.names[i]} <b>{v}</b>
            <i style={{ transform: `scaleX(${v / 500})`, background: INKS[i] }} />
          </p>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function TwoCharts({ w, sets }: { w: TrendWords["two"]; sets: [Ohlc[], Ohlc[]] }) {
  const [k, setK] = useState(0);
  const of = sets[k];
  const y = fit(of, 320);
  const step = 616 / of.length;
  return (
    <figure className="twocharts side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <div className="verdict" aria-live="polite">
        <b data-ink={k ? "down" : "up"}>{w.says[k]}</b>
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <Bars of={of} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2.4} />
      </svg>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const FLAT = walkThrough([50, 53, 48.5, 52, 47.8, 52.4, 49, 51.6, 50], 5, 8);
export function Still({ w }: { w: TrendWords["still"] }) {
  const [n, setN] = useState(0);
  const y = scaleY(42, 58, 220);
  const step = 616 / FLAT.length;
  return (
    <figure className="still side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.market, sum: "₹0" }, { name: w.cost, sum: inr(n * 75), ink: "down" }]} />
      </div>
      <svg viewBox="0 0 620 220" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={(5 + i * 9) * step} width={step * 5} height={220} fill="var(--down)" fillOpacity={0.24} />
        ))}
        <Bars of={FLAT} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
      </svg>
      <button type="button" className="hold needs-hand" onClick={() => setN(n === 4 ? 0 : n + 1)}>
        {n === 4 ? w.again : w.hand}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const LONG = walkThrough([126, 121, 123, 114, 117, 107, 110, 99, 95, 101.5], 6, 17);
export function Cheat({ w }: { w: TrendWords["cheat"] }) {
  const [n, setN] = useState(5);
  const line = averageOf(LONG, n);
  const above = LONG[LONG.length - 1].close > line[line.length - 1];
  const y = fit(LONG, 320);
  const step = 616 / LONG.length;
  return (
    <figure className="cheat side">
      <div className="verdict" aria-live="polite">
        <b data-ink={above ? "up" : "down"}>{above ? w.above[1] : w.below[1]}</b> {above ? w.above[0] : w.below[0]}
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <Bars of={LONG} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={1.8} />
        <path d={lineOf(line.map(y), (i) => 2 + (i + n - 0.5) * step)} fill="none" stroke="var(--gold)" strokeWidth={3.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <Pull name={w.hand} show={String(n)} say={`${n}. ${(above ? w.above : w.below).join(": ")}`} min={5} max={40} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
