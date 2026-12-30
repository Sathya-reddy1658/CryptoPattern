"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { fill } from "@/lib/ui/fill";
import type { DotWords } from "@/lib/ui/stories/dots";
import { walkThrough } from "@/lib/ui/walk";
import { Dot, fit, Plot, Rule, scaleY, swings } from "./bars";
import { End, inr, Pull, Sums } from "./hands";
import { takeFocus } from "./use-hold";

type At = { x: (i: number) => number; y: (p: number) => number };
/** Dots just above the peaks and just below the valleys. */
const Turns = ({ at, of, ink = "var(--gold)" }: { at: At; of: ReturnType<typeof swings>; ink?: string }) => of.map((s) => <Dot key={`${s.at}${s.peak}`} x={at.x(s.at)} y={at.y(s.price) + (s.peak ? -13 : 13)} ink={ink} />);
const Fog = ({ at, from, to }: { at: At; from: number; to: number }) => <rect x={at.x(from - 0.5)} width={at.x(to + 0.5) - at.x(from - 0.5)} height={320} fill="#8b90a5" fillOpacity={0.28} />;

/** The opening: five more candles until the peak is a peak. It stands at `peak`. */
export function Top({ w, name, candles, peak }: { w: DotWords["top"]; name: string; candles: Ohlc[]; peak: number }) {
  const [k, setK] = useState(0);
  const done = k === 5;
  return (
    <section className="open top" id="top" data-stage={done ? "asked" : "wait"}>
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
          of={candles}
          n={peak + 1 + k}
          alt={w.alt}
          back={(at) => k > 0 && !done && <Fog at={at} from={peak + 1} to={peak + k} />}
          front={(at) => <Dot x={at.x(peak)} y={at.y(candles[peak].high) - 13} ink={done ? "var(--gold)" : "#5b6076"} />}
        />
      </div>
      <div className="open-hand shell">
        <p className="top-count needs-hand num" aria-live="polite">
          <b>{k}/5</b> {w.count}
          {k > 0 && <>, {fill(w.hours, { n: k * 4 })}</>}
        </p>
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button type="button" className="hold needs-hand" onClick={() => setK(k + 1)}>
            {w.hand}
          </button>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

export function Shape({ w }: { w: DotWords["shape"] }) {
  const [peak, setPeak] = useState(8);
  const [valley, setValley] = useState(5);
  const k = peak > 0 && valley > 0 ? "up" : peak < 0 && valley < 0 ? "down" : "none";
  const points = [92, 106, 94, 106 + peak, 94 + valley, 100 + (peak + valley) / 2];
  const of = walkThrough(points, 6, 3);
  const spots = [5, 11, 17, 23];
  const y = scaleY(80, 120, 320);
  const hand = (name: string, value: number, on: (v: number) => void) => {
    const say = value > 0 ? w.higher : w.lower;
    // There is no "equal": the grip jumps over the middle.
    return <Pull name={name} show={say} say={say} min={-9} max={9} step={1} value={value} on={(v) => on(v || -Math.sign(value))} />;
  };
  return (
    <figure className="shape side">
      <div className="verdict" aria-live="polite">
        <b data-ink={k === "none" ? "gold" : k}>{w.names[k]}</b> {w.says[k]}
      </div>
      <Plot
        of={of}
        y={y}
        alt={w.alt}
        front={(at) => {
          const spot = (i: number) => ({ x: at.x(spots[i]), y: i % 2 ? at.y(of[spots[i]].low) + 13 : at.y(of[spots[i]].high) - 13 });
          return (
            <>
              {[0, 1].map((i) => (
                <Rule key={i} d={`M${spot(i).x} ${spot(i).y}L${spot(i + 2).x} ${spot(i + 2).y}`} ink={(i ? valley : peak) > 0 ? "var(--up)" : "var(--down)"} dashed />
              ))}
              {spots.map((_, i) => (
                <Dot key={i} {...spot(i)} />
              ))}
            </>
          );
        }}
      />
      {hand(w.peak, peak, setPeak)}
      {hand(w.valley, valley, setValley)}
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function FogOver({ w, candles }: { w: DotWords["fog"]; candles: Ohlc[] }) {
  const [n, setN] = useState(24);
  const all = swings(candles, 5);
  const known = all.filter((s) => s.at + 5 < n);
  const hidden = all.filter((s) => s.at < n && s.at + 5 >= n);
  return (
    <figure className="fog side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.known, sum: known.length, ink: "gold" }, { name: w.hidden, sum: hidden.length }]} />
      </div>
      <Plot of={candles} n={n} alt={w.alt} wick={1.6} front={(at) => (
        <>
          <Fog at={at} from={n - 5} to={n - 1} />
          <Turns at={at} of={known} />
        </>
      )} />
      <Pull name={w.hand} say={`${w.known}: ${known.length}. ${w.hidden}: ${hidden.length}`} min={24} max={candles.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

/** `at` holds the candles of the two valleys, the two peaks, the close below and the way back. */
export function RealShift({ w, candles, at: spots }: { w: DotWords["real"]; candles: Ohlc[]; at: [number, number, number, number, number, number] }) {
  const [v1, v2, p1, p2, below, back] = spots;
  // A turn counts from its fifth lower or higher candle on, as everywhere in this lesson.
  const [n, setN] = useState(p1);
  const k = n > back ? 3 : n > below ? 2 : n > p2 + 5 ? 1 : 0;
  return (
    <figure className="shift side">
      <div className="verdict" aria-live="polite">
        <b data-ink={(["up", "down", "gold", "gold"] as const)[k]}>{w.steps[k][0]}</b> {w.steps[k][1]}
      </div>
      <Plot
        of={candles}
        n={n}
        alt={w.alt}
        front={(at) => {
          const ray = (a: number, b: number, side: "low" | "high") => {
            const rise = (candles[b][side] - candles[a][side]) / (b - a);
            return `M${at.x(a)} ${at.y(candles[a][side])}L${at.x(below)} ${at.y(candles[a][side] + rise * (below - a))}`;
          };
          return (
            <>
              <Rule d={ray(v1, v2, "low")} ink="var(--up)" dashed />
              {k > 0 && <Rule d={ray(p1, p2, "high")} dashed />}
              {[v1, v2].map((i) => (
                <Dot key={i} x={at.x(i)} y={at.y(candles[i].low)} />
              ))}
              {[p1, p2].map((i) => n > i + 5 && <Dot key={i} x={at.x(i)} y={at.y(candles[i].high)} />)}
            </>
          );
        }}
      />
      <Pull name={w.hand} say={w.steps[k].join(". ")} min={p1} max={candles.length} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const BOUGHT = walkThrough([90, 99, 91.5, 103, 94.4, 100], 5, 11).map((c, i) => (i === 19 ? { ...c, low: 94 } : { ...c, low: Math.max(c.low, i > 14 ? 94.3 : 0) }));
export function StopBelow({ w }: { w: DotWords["stop"] }) {
  const [sum, setSum] = useState(15_000);
  const y = scaleY(88, 105, 320);
  const line = (p: number, ink: string, text: string, above = false) => (
    <span data-ink={ink} className={above ? "above" : ""} style={{ top: `${(y(p) / 320) * 100}%`, right: 0 }}>
      {text}
    </span>
  );
  return (
    <figure className="below side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.loss, sum: `−${inr(sum * 0.065)}`, note: fill(w.costs, { n: inr(sum * 0.003) }), ink: "down" }]} />
      </div>
      <div className="lined num">
        <Plot
          of={BOUGHT}
          slots={36}
          y={y}
          alt={w.alt}
          back={(at) => <rect x={at.x(24)} y={at.y(100)} width={620 - at.x(24)} height={at.y(93.5) - at.y(100)} fill="var(--down)" fillOpacity={0.24} />}
          front={(at) => (
            <>
              <Rule d={`M${at.x(24)} ${at.y(100)}H620`} ink="#f6f1e8" />
              <Rule d={`M${at.x(19)} ${at.y(94)}H620`} dashed />
              <Rule d={`M${at.x(24)} ${at.y(93.5)}H620`} ink="var(--down)" />
              <Dot x={at.x(19)} y={at.y(94) + 11} ink="var(--gold)" />
            </>
          )}
        />
        {line(100, "", w.entry, true)}
        {line(94, "gold", w.valley, true)}
        {line(93.5, "down", w.exit)}
      </div>
      <Pull name={w.hand} show={inr(sum)} say={inr(sum)} min={1000} max={15_000} step={500} value={sum} on={setSum} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Neighbours({ w, candles }: { w: DotWords["rule"]; candles: Ohlc[] }) {
  const [n, setN] = useState(1);
  const found = swings(candles, n);
  return (
    <figure className="neighbours side">
      <div className="verdict" aria-live="polite">
        <b data-ink={n === 5 ? "gold" : undefined}>
          {found.length} {w.dots}
        </b>
      </div>
      <Plot of={candles} y={fit(candles, 320, 0.1)} alt={w.alt} wick={1.6} front={(at) => <Turns at={at} of={found} />} />
      <Pull name={w.hand} show={String(n)} say={`${n}. ${found.length} ${w.dots}`} min={1} max={5} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
