"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { RulerWords } from "@/lib/ui/stories/ruler";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, fit, Plot, Rule } from "./bars";
import { End, Pull, Sums } from "./hands";
import { takeFocus } from "./use-hold";

type Point = [candle: number, price: number];
type At = { x: (i: number) => number; y: (p: number) => number };
const priceAt = (a: Point, b: Point, i: number) => a[1] + ((b[1] - a[1]) / (b[0] - a[0])) * (i - a[0]);
/** The line through two points, from one candle to another. */
const through = ({ x, y }: At, a: Point, b: Point, end: number, from = a[0]) => `M${x(from)} ${y(priceAt(a, b, from))}L${x(end)} ${y(priceAt(a, b, end))}`;
/** Example candles that touch the line with their lows where they should, and nowhere else. */
const resting = (of: Ohlc[], a: Point, b: Point, touches: number[], gap = 0.4) =>
  of.map((c, i) => {
    const at = priceAt(a, b, i);
    return { ...c, low: touches.includes(i) ? at : Math.max(c.low, Math.min(c.open, c.close, at + gap)) };
  });
const low = (of: Ohlc[], i: number): Point => [i, of[i].low];
const high = (of: Ohlc[], i: number): Point => [i, of[i].high];

const ANY = walkThrough([50, 66, 56, 74, 58, 70, 62, 67], 5, 13);
const HOPES: [Point, Point, string][] = [
  [high(ANY, 14), high(ANY, 24), "var(--down)"],
  [high(ANY, 5), high(ANY, 34), "#a9b6f0"],
  [low(ANY, 9), low(ANY, 19), "var(--gold)"],
  [low(ANY, 19), low(ANY, 30), "var(--up)"],
];
/** The opening: whatever you hope for, the ruler agrees. */
export function Hope({ w, name }: { w: RulerWords["hope"]; name: string }) {
  const [k, setK] = useState<number>();
  const [seen, setSeen] = useState<number[]>([]);
  const done = seen.length === 4;
  return (
    <section className="open hope" id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.later}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="shell">
        <Plot
          of={ANY}
          alt={w.alt}
          front={(at) =>
            HOPES.map(([a, b, ink], i) =>
              i === k || done ? (
                <g key={ink}>
                  <Rule d={through(at, a, b, ANY.length - 1)} ink={ink} />
                  <Dot x={at.x(a[0])} y={at.y(a[1])} />
                  <Dot x={at.x(b[0])} y={at.y(b[1])} />
                </g>
              ) : null,
            )
          }
        />
      </div>
      <div className="open-hand shell">
        <div className="needs-hand">
          <p className="hope-found" aria-live="polite">
            {k === undefined || done ? " " : w.found}
          </p>
          <Pull
            name={w.hand}
            show={k === undefined ? "" : w.hopes[k]}
            say={k === undefined ? w.hand : w.hopes[k]}
            min={0}
            max={3}
            step={0.02}
            value={k ?? 1.5}
            on={(v) => {
              const next = Math.round(v);
              setK(next);
              if (!seen.includes(next)) setSeen([...seen, next]);
            }}
          />
        </div>
        {done && (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

const [ONE, TWO]: [Point, Point] = [[4, 99.5], [14, 104.5]];
const RISING = resting(walkThrough([103, 100, 110, 105, 113, 110, 121], 5, 10), ONE, TWO, [4, 14, 24]);
/** The same market upside down: lows become highs. */
const over = (p: number) => 220 - p;
const FALLING = RISING.map((c) => ({ open: over(c.open), close: over(c.close), high: over(c.low), low: over(c.high) }));
export function Third({ w }: { w: RulerWords["third"] }) {
  const [falls, setFalls] = useState(0);
  const [n, setN] = useState(19);
  const k = n < 22 ? 0 : n < 26 ? 1 : 2;
  const turn = ([i, p]: Point): Point => [i, falls ? over(p) : p];
  const [a, b] = [turn(ONE), turn(TWO)];
  return (
    <figure className="third side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={falls === i} onClick={() => setFalls(i)}>
            {p}
          </button>
        ))}
      </div>
      <div className="verdict" aria-live="polite">
        <b data-ink={k === 2 ? "gold" : undefined}>{w.names[k]}</b> {w.says[k]}
      </div>
      <Plot
        of={falls ? FALLING : RISING}
        n={n}
        alt={w.alt}
        front={(at) => (
          <>
            <Rule d={through(at, a, b, 29)} dashed={k < 2} />
            {[4, 14, 24].map((i) => i < n && <Dot key={i} x={at.x(i)} y={at.y(priceAt(a, b, i))} />)}
          </>
        )}
      />
      <Pull name={w.hand} say={w.names[k]} min={19} max={30} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Day({ w, of }: { w: RulerWords["day"]; of: { low: number; second: number; last: number; turns: number[] } }) {
  const [a, b]: [Point, Point] = [[0, of.low], [12, of.second]];
  const first: Ohlc = { open: of.low + 1.2, high: of.turns[0] + 0.3, low: of.low, close: of.turns[0] };
  const candles = resting([first, ...walkThrough(of.turns, 4, 13)], a, b, [0, 12]);
  const [i, setI] = useState(12);
  const [line, price] = [priceAt(a, b, i), candles[i].close];
  const rupees = (v: number) => `₹${v.toFixed(2).replace(/\.00$/, "")}`;
  return (
    <figure className="day side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.line, sum: rupees(line), ink: "gold" }, { name: w.price, sum: rupees(price) }]} />
        <p className="day-dip">
          {w.dip}: <b data-ink="down" className="num">−{(((price - line) / price) * 100).toFixed(1)}%</b>
        </p>
      </div>
      <Plot
        of={candles}
        n={i + 1}
        alt={w.alt}
        back={(at) => <rect x={at.x(i) - 10} y={at.y(price)} width={20} height={at.y(line) - at.y(price)} fill="var(--down)" fillOpacity={0.4} />}
        front={(at) => (
          <>
            <Rule d={through(at, a, b, of.last)} dashed />
            <Rule d={through(at, a, b, i)} />
            <Dot x={at.x(i)} y={at.y(line)} />
          </>
        )}
      />
      <Pull name={w.hand} show={String(i + 1)} say={`${w.hand} ${i + 1}. ${w.line} ${rupees(line)}`} min={1} max={of.last + 1} step={1} value={i + 1} on={(v) => setI(v - 1)} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const SLOWS = walkThrough([100, 109, 105, 114, 110, 117, 112.5, 118, 115, 121, 118, 124], 4, 5);
export function Steep({ w }: { w: RulerWords["steep"] }) {
  const [rise, setRise] = useState(1);
  const [a, b]: [Point, Point] = [low(SLOWS, 0), [1, SLOWS[0].low + rise]];
  const at = SLOWS.findIndex((c, i) => c.close < priceAt(a, b, i));
  const says = at < 0 ? w.holds : fill(w.breaks, { n: at });
  const y = fit(SLOWS, 320);
  return (
    <figure className="steep side">
      <div className="verdict" aria-live="polite">
        <b data-ink={at < 0 ? "up" : "down"}>{says}</b>
      </div>
      <Plot
        of={SLOWS}
        alt={w.alt}
        y={y}
        front={(p) => (
          <>
            <Rule d={through(p, a, b, SLOWS.length - 1)} ink={at < 0 ? "var(--gold)" : "var(--down)"} />
            {at >= 0 && <Dot x={p.x(at)} y={p.y(SLOWS[at].close)} />}
          </>
        )}
      />
      <Pull name={w.hand} show={`+₹${rise.toFixed(1)} ${w.a}`} say={`₹${rise.toFixed(1)} ${w.a}. ${says}`} min={0.3} max={2} step={0.1} value={rise} on={setRise} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// One long wick at candle 9. The honest line respects it, the bent one runs over it.
const WICK = walkThrough([101, 108, 104.5, 112, 108, 117], 5, 31).map((c, i) => (i === 0 ? { ...c, low: 100.4 } : i === 9 ? { ...c, low: 101.2 } : c));
const NEAR = walkThrough([107, 100, 110, 103, 113, 107, 117], 5, 9);
const BROKE = walkThrough([103, 100, 110, 105, 114, 104, 109], 5, 12);
const CHEATS: { of: Ohlc[]; cheat: [Point, Point]; honest: [Point, Point] }[] = [
  { of: WICK, cheat: [low(WICK, 0), [19, 107.3]], honest: [low(WICK, 0), low(WICK, 9)] },
  { of: NEAR, cheat: [low(NEAR, 4), low(NEAR, 7)], honest: [low(NEAR, 4), low(NEAR, 14)] },
  { of: BROKE, cheat: [low(BROKE, 4), low(BROKE, 24)], honest: [low(BROKE, 4), low(BROKE, 15)] },
];
export function Cheats({ w }: { w: RulerWords["cheat"] }) {
  const [k, setK] = useState(0);
  const [honest, setHonest] = useState(false);
  const { of, ...lines } = CHEATS[k];
  const [a, b] = lines[honest ? "honest" : "cheat"];
  return (
    <figure className="cheats side">
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button
            key={p}
            type="button"
            aria-pressed={k === i}
            onClick={() => {
              setK(i);
              setHonest(false);
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <p className="cheat-say" aria-live="polite">
        {(honest ? w.honest : w.cheats)[k]}
      </p>
      <Plot
        of={of}
        alt={w.alt}
        front={(at) => (
          <>
            <Rule d={through(at, a, b, of.length - 1)} ink={honest ? "var(--gold)" : "var(--down)"} />
            <Dot x={at.x(a[0])} y={at.y(a[1])} />
            <Dot x={at.x(b[0])} y={at.y(b[1])} />
          </>
        )}
      />
      <button type="button" className="hold needs-hand" onClick={() => setHonest(!honest)}>
        {w.show[honest ? 1 : 0]}
      </button>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

// Until candle 22 all three are the same.
const PAST = [103, 100, 110, 105, 114];
const start = walkThrough(PAST, 5, 12);
const down: Ohlc[] = [
  { open: 114, high: 114.4, low: 111.2, close: 111.6 },
  { open: 111.6, high: 112, low: 107.9, close: 108.3 },
  { open: 108.3, high: 108.8, low: 106.4, close: 106.9 },
];
const FUTURES = [[106.9, 101, 104, 96], [106.9, 109, 106.2, 108.4], [106.9, 105.8, 112, 110, 117]].map((p) => [...start, ...down, ...walkThrough(p, 5, 6)].slice(0, 38));
const [LOW1, LOW2] = [low(start, 4), low(start, 15)];
export function After({ w }: { w: RulerWords["after"] }) {
  const [k, setK] = useState<number>();
  const y = fit(FUTURES.flat(), 320);
  return (
    <figure className="after side">
      <div className="verdict" aria-live="polite">
        <b data-ink={k === undefined ? "gold" : (["down", undefined, "up"] as const)[k]}>{k === undefined ? "?" : w.picks[k]}</b> {k === undefined ? "" : w.says[k]}
      </div>
      <Plot of={FUTURES[k ?? 0]} n={k === undefined ? 23 : 38} slots={38} y={y} alt={w.alt} front={(at) => <Rule d={through(at, LOW1, LOW2, 30)} dashed />} />
      <div className="picks" role="group" aria-label={w.set}>
        {w.picks.map((p, i) => (
          <button key={p} type="button" aria-pressed={k === i} onClick={() => setK(i)}>
            {p}
          </button>
        ))}
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
