"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { GaugeWords } from "@/lib/ui/stories/gauge";
import type { TriesWords } from "@/lib/ui/stories/tries";
import { walkThrough } from "@/lib/ui/walk";
import { averageOf, fit, lineOf, Plot, Rule, scaleY } from "./bars";
import { Cold, Picks, Verdict } from "./cold";
import { Dial } from "./dial";
import { End, inr, Pull, signed, Sums } from "./hands";
import { Tries, type Tested } from "./tries";

/** A real signal of the study. The trade starts at the close of candle `from` and ends at `exit` in candle `out`. */
export function SellSignal({ w, name, candles, from, out, entry, exit, cost }: { w: GaugeWords["open"]; name: string; candles: Ohlc[]; from: number; out: number; entry: number; exit: number; cost: number }) {
  const [n, setN] = useState(from);
  const [done, setDone] = useState(false);
  const price = n >= out ? exit : candles[n].close;
  const result = n === from ? 0 : 20_000 * ((entry - price) / entry - cost);
  return (
    <Cold
      look="sellsignal"
      name={name}
      done={done}
      w={w}
      art={
        <>
          <Sums rows={[{ name: w.now, sum: signed(result), ink: result < 0 ? "down" : result ? "up" : undefined }]} />
          <Plot of={candles} n={n + 1} alt={w.alt} front={({ x, y }) => <Rule d={`M${x(from)} ${y(entry)}H620`} ink="#f6f1e8" dashed />} />
        </>
      }
    >
      <Pull
        name={w.hand}
        say={signed(result)}
        min={from}
        max={out}
        step={1}
        value={n}
        on={(v) => {
          setN(v);
          if (v === out) setDone(true);
        }}
      />
    </Cold>
  );
}

const range = (of: Ohlc[]) => of.reduce((sum, c) => sum + c.high - c.low, 0) / of.length;
/** The study smooths RSI in a longer way. Here the plain average of 14 steps is enough to show what it is made of. */
const rsi = (of: Ohlc[]) => {
  const steps = of.slice(-14).map((c, i, all) => c.close - (i ? all[i - 1].close : c.open));
  const gain = steps.reduce((a, d) => a + Math.max(d, 0), 0);
  const loss = steps.reduce((a, d) => a + Math.max(-d, 0), 0);
  return (100 * gain) / (gain + loss || 1);
};
const band = (of: Ohlc[], side: 1 | -1) => {
  const mid = averageOf(of, 20);
  return mid.map((m, i) => m + side * 2 * Math.sqrt(of.slice(i, i + 20).reduce((a, c) => a + (c.close - m) ** 2, 0) / 20));
};

const BASE = walkThrough([500, 512, 505, 524, 512, 530, 519, 534], 5, 13);
export function OneWitness({ w }: { w: GaugeWords["common"] }) {
  const [last, setLast] = useState(536);
  const open = BASE[BASE.length - 1].close;
  const of = [...BASE, { open, close: last, high: Math.max(open, last) + 2, low: Math.min(open, last) - 2 }];
  const top = band(of, 1);
  const values = [Math.round(rsi(of)), `₹${averageOf(of, 20).at(-1)?.toFixed(1)}`, `₹${range(of.slice(-14)).toFixed(1)}`, `₹${top.at(-1)?.toFixed(1)}`];
  return (
    <figure className="witness side">
      <dl className="four num" aria-live="polite">
        {w.names.map((t, i) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{values[i]}</dd>
          </div>
        ))}
      </dl>
      <Plot
        of={of}
        y={scaleY(478, 584, 320)}
        alt={w.alt}
        front={({ x, y }) => (
          <>
            <Rule d={lineOf(averageOf(of, 20).map(y), (i) => x(i + 19))} />
            <Rule d={lineOf(top.map(y), (i) => x(i + 19))} ink="#8b90a5" />
          </>
        )}
      />
      <Pull name={w.hand} show={`₹${last}`} say={`₹${last}. ${w.names.map((t, i) => `${t} ${values[i]}`).join(", ")}`} min={490} max={572} step={2} value={last} on={setLast} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function OneSum({ w, p }: { w: GaugeWords["sum"]; p: GaugeWords["p"] }) {
  const [gain, setGain] = useState(p.gain);
  const [loss, setLoss] = useState(p.loss);
  const value = Math.round((100 * gain) / (gain + loss));
  const big = w.big[value < 45 ? 0 : value > 55 ? 2 : 1];
  return (
    <figure className="onesum side">
      <Verdict big={`RSI ${value}`} ink="gold">
        {big}. <span className="num">{fill(w.formula, { g: gain, l: loss })}</span>
      </Verdict>
      <Dial value={value} alt={w.alt} />
      <Pull name={w.gain} show={`₹${gain}`} say={`₹${gain}. RSI ${value}`} min={0.5} max={6} step={0.5} value={gain} on={setGain} />
      <Pull name={w.loss} show={`₹${loss}`} say={`₹${loss}. RSI ${value}`} min={0.5} max={6} step={0.5} value={loss} on={setLoss} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function TwoSignals({ w, tw, of }: { w: GaugeWords["test"]; tw: TriesWords; of: Tested[] }) {
  const [k, setK] = useState(0);
  return (
    <div className="twosignals">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Tries key={k} w={tw} of={of[k]} end={w.ends[k]} why={w.whys[k]} tag={w.tag} />
    </div>
  );
}

const LONG = walkThrough([500, 520, 511, 540, 530, 562, 548, 556, 520, 534, 496, 508, 480], 5, 19);
export function TwoJobs({ w }: { w: GaugeWords["jobs"] }) {
  const [k, setK] = useState(0);
  const [n, setN] = useState(30);
  const mid = averageOf(LONG, 20);
  const up = LONG[n].close > mid[n - 19];
  const normal = range(LONG.slice(n - 13, n + 1));
  const size = `₹${normal.toFixed(1)}`;
  return (
    <figure className="twojobs side">
      <Picks name={w.set} of={w.picks} at={k} on={setK} />
      <Verdict big={k ? fill(w.size, { n: size }) : up ? w.above : w.below} ink={k ? "gold" : up ? "up" : "down"}>
        {k ? w.sizeSay : w.trendSay}
      </Verdict>
      <Plot
        of={LONG}
        n={n + 1}
        alt={w.alt}
        front={({ x, y }) =>
          k ? (
            <>
              <rect x={x(n - 13) - 4} width={x(n) - x(n - 13) + 8} y={y(LONG[n].close + normal / 2)} height={y(0) - y(normal)} fill="var(--gold)" fillOpacity={0.35} />
              <Rule d={`M${x(n - 13)} ${y(LONG[n].close + normal / 2)}H${x(n)}M${x(n - 13)} ${y(LONG[n].close - normal / 2)}H${x(n)}`} />
            </>
          ) : (
            <Rule d={lineOf(mid.slice(0, n - 18).map(y), (i) => x(i + 19))} />
          )
        }
      />
      <Pull name={w.hand} say={k ? size : up ? w.above : w.below} min={20} max={LONG.length - 1} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const LINES = [
  { of: averageOf(LONG, 5), from: 4, ink: "#7fb7ff" },
  { of: averageOf(LONG, 9), from: 8, ink: "#e58bd8" },
  { of: averageOf(LONG, 20), from: 19, ink: "var(--gold)" },
  { of: averageOf(LONG, 30), from: 29, ink: "#ff8a4c" },
  { of: band(LONG, 1), from: 19, ink: "#8b90a5" },
  { of: band(LONG, -1), from: 19, ink: "#8b90a5" },
];
export function CleanUp({ w }: { w: GaugeWords["clean"] }) {
  const [on, setOn] = useState(LINES.map((_, i) => i));
  const n = on.length;
  return (
    <figure className="cleanup side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.of.map((t, i) => (
          <button key={t} type="button" aria-pressed={on.includes(i)} onClick={() => setOn(on.includes(i) ? on.filter((k) => k !== i) : [...on, i])}>
            {t}
          </button>
        ))}
      </div>
      <Verdict big={n ? fill(w.lines, { n }).replace("1 lines", "1 line") : w.none} ink={n < 2 ? "gold" : undefined}>
        {n > 1 ? w.many : n ? w.few : w.noneSay}
      </Verdict>
      <Plot of={LONG} y={fit(LONG, 320, 0.12)} alt={w.alt} front={({ x, y }) => on.map((k) => <Rule key={k} ink={LINES[k].ink} d={lineOf(LINES[k].of.map(y), (i) => x(i + LINES[k].from))} />)} />
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function RoomForStop({ w, p }: { w: GaugeWords["worth"]; p: GaugeWords["p"] }) {
  const [m, setM] = useState(1.5);
  const stop = p.price - m * p.atr;
  const far = ((p.price - stop) / p.price) * 100;
  const size = 400 / ((far + 0.3) / 100);
  const of = walkThrough([p.price - 2 * p.atr, p.price + p.atr, p.price - p.atr * 0.4, p.price + p.atr * 0.8, p.price], 6, 2);
  const y = scaleY(p.price - 3.4 * p.atr, p.price + 1.6 * p.atr, 320);
  return (
    <figure className="roomstop side">
      <div aria-live="polite">
        <Sums rows={[{ name: `${w.stop}, −${far.toFixed(2).replace(/0$/, "")}%`, sum: inr(stop), ink: "down" }, { name: w.size, sum: inr(size), ink: "gold" }]} />
      </div>
      <Plot
        of={of}
        slots={40}
        y={y}
        alt={w.alt}
        front={(at) => (
          <>
            <rect x={at.x(24)} width={620 - at.x(24)} y={at.y(p.price)} height={at.y(stop) - at.y(p.price)} fill="var(--down)" fillOpacity={0.16} />
            {[1, 2, 3].filter((i) => i <= m).map((i) => (
              <Rule key={i} d={`M${at.x(24)} ${at.y(p.price - i * p.atr)}H620`} ink="#5b6076" dashed />
            ))}
            <Rule d={`M${at.x(24)} ${at.y(p.price)}H620`} ink="#f6f1e8" />
            <Rule d={`M${at.x(24)} ${at.y(stop)}H620`} ink="var(--down)" />
          </>
        )}
      />
      <Pull name={w.hand} show={String(m)} say={`${m}. ${w.stop} ${inr(stop)}. ${w.size}: ${inr(size)}`} min={0.5} max={3} step={0.5} value={m} on={setM} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
