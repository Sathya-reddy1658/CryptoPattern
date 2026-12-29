"use client";

import { useEffect, useState } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { LevelWords } from "@/lib/ui/stories/levels";
import { walkThrough } from "@/lib/ui/walk";
import { Bars, scaleY } from "./bars";
import { End, Pull, signed, Sums } from "./hands";
import { takeFocus } from "./use-hold";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const [FIRST, SECOND] = [65_809, 65_745];

/** Stays round when the chart is stretched. */
const Dot = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}h0.01`} stroke="#f6f1e8" strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />;

/** The opening: aim, let the days pass, miss. The second turn is candle `turn`. */
export function Aim({ w, name, candles, turn }: { w: LevelWords["aim"]; name: string; candles: Ohlc[]; turn: number }) {
  const [line, setLine] = useState(66_100);
  const [ran, setRan] = useState(false);
  const [n, setN] = useState(12);
  const done = n >= candles.length;
  useEffect(() => {
    if (!ran || done) return;
    const id = setTimeout(() => setN((v) => (motionAllowed() ? v + 1 : candles.length)), 110);
    return () => clearTimeout(id);
  }, [ran, done, n, candles.length]);
  const y = scaleY(63_600, 66_500, 320);
  const step = 616 / candles.length;
  const off = SECOND - line;
  return (
    <section className="open aim" id="top" data-stage={done ? "asked" : ran ? "run" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{off ? fill(off < 0 ? w.miss : w.past, { n: Math.abs(off) }) : w.hit}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="shell">
        <div className="aim-chart num">
        <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          <Bars of={candles.slice(0, n)} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
          <path d={`M0 ${y(line)}H620`} stroke="var(--gold)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
          <Dot x={2 + 7.5 * step} y={y(FIRST)} />
          {done && <Dot x={2 + (turn + 0.5) * step} y={y(SECOND)} />}
        </svg>
        <b style={{ top: `${(y(line) / 320) * 100}%` }}>{usd(line)}</b>
      </div>
      </div>
      <div className="open-hand shell">
        {!ran && (
          <div className="needs-hand">
            <Pull name={w.hand} show={usd(line)} say={usd(line)} min={65_400} max={66_400} step={5} value={line} on={setLine} />
          </div>
        )}
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button type="button" className="hold needs-hand" disabled={ran} onClick={() => setRan(true)}>
            {w.run}
          </button>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** One line that grows into a zone. `normal` is the size of a normal candle on this chart. */
export function Thick({ w, candles, turns, normal }: { w: LevelWords["zone"]; candles: Ohlc[]; turns: [number, number]; normal: number }) {
  const [part, setPart] = useState(0);
  const tall = part * normal;
  // The line sits on the first turn. As a zone it opens around both of them.
  const [low, high] = part === 0 ? [FIRST, FIRST] : [(FIRST + SECOND) / 2 - tall / 2, (FIRST + SECOND) / 2 + tall / 2];
  const k = low > SECOND || high < FIRST ? 0 : part > 1 ? 2 : 1;
  const y = scaleY(63_600, 66_700, 320);
  const step = 616 / candles.length;
  return (
    <figure className="thick side">
      <div className="verdict" aria-live="polite">
        <span>{w.states[k]}</span>
        <small>
          {w.tick} <b data-ink={high < 65_820 ? "down" : "up"}>{w.ticks[high < 65_820 ? 0 : 1]}</b>
        </small>
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <rect y={y(high)} width={620} height={Math.max(2, y(low) - y(high))} fill="var(--gold)" fillOpacity={part ? 0.3 : 1} />
        <Bars of={candles} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
        {turns.map((i, t) => (
          <Dot key={i} x={2 + (i + 0.5) * step} y={y([FIRST, SECOND][t])} />
        ))}
      </svg>
      <Pull name={w.hand} show={`${Math.round(part * 100)}% ${w.of}`} say={`${Math.round(part * 100)}% ${w.of}. ${w.states[k]}`} min={0} max={2} step={0.05} value={part} on={setPart} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const MONTHS = walkThrough([112, 100.6, 111, 101, 119.6, 110.6, 120.2, 109.8, 119.4, 104, 100.4, 110.2, 105], 6, 14);
const GOOD = [[99, 102], [109, 111.6], [118.6, 121.4]];
const REST = [105.6, 113.8, 97.4, 115.9, 103.6, 107.8, 117.3, 122.8, 104.6, 112.6, 106.7, 114.8];
export function Boxes({ w }: { w: LevelWords["boxes"] }) {
  const [n, setN] = useState(15);
  const y = scaleY(96, 124, 340);
  const step = 616 / MONTHS.length;
  return (
    <figure className="boxes side">
      <div className="verdict" aria-live="polite">
        <span>{w.says[n > 8 ? 0 : n > 3 ? 1 : 2]}</span>
      </div>
      <svg viewBox="0 0 620 340" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        {n === 3
          ? GOOD.map(([low, high]) => <rect key={low} y={y(high)} width={620} height={y(low) - y(high)} fill="var(--gold)" fillOpacity={0.3} />)
          : [...GOOD.map(([a, b]) => (a + b) / 2), ...REST.slice(0, n - 3)].map((p) => <path key={p} d={`M0 ${y(p)}H620`} stroke="var(--gold)" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
        <Bars of={MONTHS} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={1.4} />
      </svg>
      <Pull name={w.hand} show={String(n)} say={String(n)} min={3} max={15} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function People({ w }: { w: LevelWords["people"] }) {
  const [p, setP] = useState(105);
  const says = [p <= 100 ? w.buys : w.waits, p < 110 ? fill(w.hurts, { n: 110 - p }) : p < 112 ? w.sells : w.fine];
  const acts = [p <= 100, p >= 110 && p < 112];
  const y = scaleY(96, 116, 300);
  return (
    <figure className="people side">
      <div className="people-two" aria-live="polite">
        {w.who.map((who, i) => (
          <p key={who} data-acts={acts[i]}>
            <small>{who}</small> {says[i]}
          </p>
        ))}
      </div>
      <svg viewBox="0 0 400 300" role="img" aria-label={w.alt}>
        {[100, 110].map((h, i) => (
          <g key={h} opacity={acts[i] ? 1 : 0.5}>
            <rect y={y(h) - 14} width={400} height={28} fill="var(--gold)" fillOpacity={acts[i] ? 0.4 : 0.12} />
            <text x={8} y={y(h) + 9} fill="var(--gold)">₹{h}</text>
          </g>
        ))}
        <path d={`M110 ${y(p)}H400`} stroke="#f6f1e8" strokeWidth={4} />
        <text x={396} y={y(p) - 10} textAnchor="end" fill="#f6f1e8" className="people-now">₹{p}</text>
      </svg>
      <Pull name={w.hand} show={`₹${p}`} say={`₹${p}. ${says.join(" ")}`} min={98} max={114} step={1} value={p} on={setP} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** A short of ₹20,000 from the close under the old low. `from` is that candle, `out` the one that reaches the stop. */
export function FakeBreak({ w, candles, from, out, entry, stop, line, cost }: { w: LevelWords["fake"]; candles: Ohlc[]; from: number; out: number; entry: number; stop: number; line: number; cost: number }) {
  const [n, setN] = useState(from);
  const price = n >= out ? stop : candles[n].close;
  const result = 20_000 * ((entry - price) / entry - cost);
  const y = scaleY(62_600, 65_800, 330);
  const step = 616 / candles.length;
  return (
    <figure className="fakeout side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.now, sum: signed(result), ink: result < 0 ? "down" : "up" }]} />
      </div>
      <div className="lined num">
        <svg viewBox="0 0 620 330" preserveAspectRatio="none" role="img" aria-label={w.alt}>
          <Bars of={candles.slice(0, n + 1)} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
          <path d={`M0 ${y(line)}H620`} stroke="var(--gold)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
          <path d={`M${from * step} ${y(stop)}H620`} stroke="var(--down)" strokeWidth={2.5} strokeDasharray={n >= out ? undefined : "8 7"} vectorEffect="non-scaling-stroke" />
        </svg>
        <span data-ink="gold" style={{ top: `${(y(line) / 330) * 100}%`, left: 0 }}>{w.low}</span>
        <span data-ink="down" className="above" style={{ top: `${(y(stop) / 330) * 100}%`, right: 0 }}>{w.stop}</span>
      </div>
      <Pull name={w.hand} say={signed(result)} min={from} max={out} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const FLIP = walkThrough([107, 100.4, 106, 100.3, 104.5, 96, 99.8, 94, 99.6, 92], 5, 27);
const BROKE = FLIP.findIndex((c) => c.close < 99);
export function Flip({ w }: { w: LevelWords["flip"] }) {
  const [n, setN] = useState(8);
  const k = n <= BROKE ? 0 : n < BROKE + 6 ? 1 : 2;
  const y = scaleY(91, 108.4, 320);
  const step = 616 / FLIP.length;
  return (
    <figure className="flip side">
      <div className="verdict" aria-live="polite">
        <b data-ink={["up", "down", "gold"][k]}>{w.names[k]}</b>
      </div>
      <svg viewBox="0 0 620 320" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <rect y={y(100.9)} width={620} height={y(99.3) - y(100.9)} fill={["var(--up)", "var(--down)", "var(--gold)"][k]} fillOpacity={0.32} />
        <Bars of={FLIP.slice(0, n)} x={(i) => 2 + (i + 0.5) * step} y={y} w={step * 0.62} wick={2} />
      </svg>
      <Pull name={w.hand} say={w.names[k]} min={8} max={FLIP.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
