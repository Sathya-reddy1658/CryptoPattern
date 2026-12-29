"use client";

import { useEffect, useRef, useState } from "react";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";
import type { OrderWords } from "@/lib/ui/stories/orders";
import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";
import { End, inr, Pull, signed, Sums } from "./hands";
import { takeFocus } from "./use-hold";

/** The opening: one press, one second, ₹60. */
export function Blink({ w, name }: { w: OrderWords["blink"]; name: string }) {
  const [stage, setStage] = useState<"wait" | "run" | "asked">("wait");
  const clock = useRef<HTMLSpanElement>(null);
  const sum = useRef<HTMLElement>(null);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (stage !== "run") return;
    const still = !motionAllowed();
    let frame = 0;
    let start = 0;
    const tick = (t: number) => {
      start ||= t;
      const p = still ? 1 : Math.min(1, (t - start) / 1000);
      clock.current!.textContent = fill(w.sec, { n: p.toFixed(2) });
      sum.current!.textContent = inr(p < 0.35 ? 10_000 : p < 0.75 ? 9_960 : 9_940);
      box.current!.style.setProperty("--p", String(p));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setStage("asked");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage, w.sec]);
  return (
    <section ref={box} className="open blink" id="top" data-stage={stage}>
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
      <div className="blink-line num" role="img" aria-label={w.alt}>
        <i />
        <b>{w.price} ₹100</b>
      </div>
      <div className="open-hand shell">
        <p className="open-cash">
          {w.have} <b ref={sum} className="num">₹10,000</b>
        </p>
        <p className="blink-clock num" aria-hidden>
          <span ref={clock}>{fill(w.sec, { n: "0.00" })}</span>
        </p>
        {stage === "asked" ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.find} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button type="button" className="hold" disabled={stage === "run"} onClick={() => setStage("run")}>
            {w.go}
          </button>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** The same second, with both prices visible. */
export function Slow({ w }: { w: OrderWords["slow"] }) {
  const [t, setT] = useState(0);
  const step = Math.min(3, Math.floor(t * 3.2 + 0.001));
  const [x, y] = [[60, 150], [250, 60], [440, 240], [560, 240]][step];
  return (
    <figure className="slow side">
      <Sums rows={[{ name: w.have, sum: w.sums[step], ink: step > 1 ? "down" : "gold" }]} />
      <p className="say" aria-live="polite">
        {w.steps[step]}
      </p>
      <svg viewBox="0 0 620 300" role="img" aria-label={w.alt}>
        <rect y={60} width={620} height={180} fill="var(--down)" opacity={0.1} />
        <path d="M0 60H620" stroke="var(--down)" strokeWidth={3} />
        <path d="M0 150H620" stroke="#fff" strokeOpacity={0.3} strokeDasharray="4 7" />
        <path d="M0 240H620" stroke="var(--up)" strokeWidth={3} />
        <text x={8} y={44} fill="var(--down-text)">{w.sellers}</text>
        <text x={612} y={140} textAnchor="end" fill="#a5a9b8">{w.screen}</text>
        <text x={8} y={276} fill="var(--up)">{w.buyers}</text>
        <path d="M60 150L250 60L440 240L560 240" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - [0, 0.34, 0.8, 1][step]} className="slow-way" />
        <circle r={10} fill="var(--gold)" className="slow-dot" style={{ transform: `translate(${x}px, ${y}px)` }} />
      </svg>
      <Pull name={w.hand} say={`${w.steps[step]}. ${w.sums[step]}`} value={t} on={setT} />
      <End end={w.end} why={w.why} />
      <p className="note">{w.tds}</p>
    </figure>
  );
}

const run = walkThrough([100, 101.6, 100.4, 98, 99.4, 97, 97.8, 95, 94.6], 5, 8);
const runY = (p: number) => 12 + ((102.6 - p) / 9) * 236;
const FILL = run.findIndex((c) => c.low <= 98) + 1;
const WAKE = run.findIndex((c) => c.low <= 95) + 1;
const drawRun = (up: boolean, n: number) => run.slice(0, n).map((c, i) => (c.close >= c.open === up ? candlePath(12 + i * 15, 9, 1.6, { high: runY(c.high), low: runY(c.low), open: runY(c.open), close: runY(c.close) }) : "")).join("");

/** One price, three orders waiting on it. */
export function Three({ w }: { w: OrderWords["three"] }) {
  const [n, setN] = useState(7);
  const done = [true, n >= FILL, n >= WAKE];
  return (
    <figure className="three">
      <svg viewBox="0 0 620 260" preserveAspectRatio="none" role="img" aria-label={w.alt}>
        <path d={`M0 ${runY(98)}H620`} stroke="var(--gold)" strokeWidth={2} strokeDasharray={done[1] ? "none" : "5 6"} vectorEffect="non-scaling-stroke" />
        <path d={`M0 ${runY(95)}H620`} stroke="var(--down)" strokeWidth={2} strokeDasharray={done[2] ? "none" : "5 6"} vectorEffect="non-scaling-stroke" />
        <path d={drawRun(true, n)} fill="var(--up)" />
        <path d={drawRun(false, n)} fill="var(--down)" />
      </svg>
      <Pull name={w.hand} say={w.rows.map((r, i) => `${r[0]}: ${done[i] ? r[2] : i === 1 ? w.wait : w.sleep}`).join(". ")} min={7} max={run.length} step={1} value={n} on={setN} />
      <ul aria-live="polite">
        {w.rows.map(([name, says, result], i) => (
          <li key={name} data-done={done[i]}>
            <b className="num">{name}</b>
            <span>{says}</span>
            <em className="num">{done[i] ? result : i === 1 ? w.wait : w.sleep}</em>
          </li>
        ))}
      </ul>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

const slide = [100, 99.2, 98.4, 97.8, 96.9, 96.2, 95.5, 93, 92.1, 91.4, 90, 89.4, 88, 87.1, 86.2, 85];
const slideY = (p: number) => 14 + ((100.6 - p) / 16.4) * 250;
const slideX = (i: number) => 190 + i * 27;
/** The quiet hours before the fall. */
const calm = [99.6, 100.1, 99.8, 100.4, 100, 100.3, 99.7, 100.1].map((p, i) => `${i ? "L" : "M"}${i * 24} ${14 + ((100.6 - p) / 16.4) * 250}`).join("");

/** A fall that jumps over the stop. One order lets go, the other holds on. */
export function Gap({ w }: { w: OrderWords["gap"] }) {
  const [at, setAt] = useState(0);
  const price = slide[at];
  const jumped = at >= 7;
  const losses = [jumped ? -700 : (price - 100) * 100, (price - 100) * 100];
  const line = (from: number, to: number) => slide.slice(from, to).map((p, i) => `${i ? "L" : "M"}${slideX(from + i)} ${slideY(p)}`).join("");
  return (
    <figure className="gap side">
      <div className="gap-two num" aria-live="polite">
        {w.names.map((name, i) => (
          <p key={name} data-state={jumped ? (i ? "open" : "sold") : "hold"}>
            <strong>{name}</strong>
            <small>{w.means[i]}</small>
            <b>{signed(losses[i])}</b>
            <em>{jumped ? (i ? w.open : w.sold) : w.hold}</em>
          </p>
        ))}
      </div>
      <svg viewBox="0 0 620 280" role="img" aria-label={w.alt}>
        <path d={`M0 ${slideY(95)}H620`} stroke="var(--gold)" strokeWidth={2} strokeDasharray="6 6" />
        <text x={612} y={slideY(95) - 9} textAnchor="end" fill="var(--gold)">₹95</text>
        <path d={`${calm}L${slideX(0)} ${slideY(100)}`} className="gap-line" />
        <path d={line(0, Math.min(at + 1, 7))} className="gap-line" />
        {jumped && (
          <>
            <path d={`M${slideX(6)} ${slideY(95.5)}L${slideX(7)} ${slideY(93)}`} stroke="var(--down)" strokeWidth={2} strokeDasharray="2 6" />
            <path d={line(7, at + 1)} className="gap-line" />
            <circle cx={slideX(7)} cy={slideY(93)} r={9} fill="none" stroke="var(--gold)" strokeWidth={3} />
          </>
        )}
        <circle cx={slideX(at)} cy={slideY(price)} r={7} fill="#f6f1e8" />
        <text x={slideX(at) + (at > 12 ? -14 : 16)} y={slideY(price) + (at > 12 ? 26 : 10)} textAnchor={at > 12 ? "end" : "start"} fill="#f6f1e8">₹{price}</text>
      </svg>
      <Pull name={w.hand} show={`₹${price}`} say={`₹${price}. ${w.names[0]} ${signed(losses[0])}. ${w.names[1]} ${signed(losses[1])}`} max={slide.length - 1} step={1} value={at} on={setAt} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}

export function Ticket({ w }: { w: OrderWords["ticket"] }) {
  const [unit, setUnit] = useState(0);
  return (
    <figure className="ticket">
      <div className="ticket-form num" role="group" aria-label={w.alt}>
        <p>{w.amount}</p>
        <div>
          <b>100</b>
          <span className="picks">
            {w.units.map((u, i) => (
              <button key={u} type="button" aria-pressed={i === unit} onClick={() => setUnit(i)}>
                {u}
              </button>
            ))}
          </span>
        </div>
        <p aria-live="polite" data-ink={unit ? "down" : "gold"}>
          {w.pay} <b>{unit ? "₹10,000" : "₹100"}</b>
        </p>
      </div>
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
      <ol className="ticket-checks">
        {w.checks.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
    </figure>
  );
}

/** ₹10,000 as 333 small parts of ₹30. Every trade takes one. */
export function Drip({ w }: { w: OrderWords["drip"] }) {
  const [day, setDay] = useState(0);
  const paid = day * 90;
  return (
    <figure className="drip">
      <Sums rows={[{ name: w.left, sum: inr(10_000 - paid), ink: "gold" }, { name: w.paid, sum: inr(paid), note: `${+(paid / 100).toFixed(1)}%`, ink: "down" }]} />
      <svg viewBox="0 0 740 180" role="img" aria-label={w.alt}>
        <defs>
          <pattern id="drip-cells" width={20} height={20} patternUnits="userSpaceOnUse">
            <rect width={16} height={16} fill="#8f8a7f" />
          </pattern>
          <pattern id="drip-gone" width={20} height={20} patternUnits="userSpaceOnUse">
            <rect width={16} height={16} fill="#e34c66" />
          </pattern>
        </defs>
        <rect width={740} height={180} fill="url(#drip-cells)" />
        {day > 0 && <path d={`M0 0H${Math.floor((day * 3) / 9) * 20}V180H0Z${(day * 3) % 9 ? `M${Math.floor((day * 3) / 9) * 20} 0h20v${((day * 3) % 9) * 20}h-20Z` : ""}`} fill="url(#drip-gone)" />}
      </svg>
      <Pull name={w.hand} show={String(day)} say={`${w.hand} ${day}. ${w.paid} ${inr(paid)}`} max={20} step={1} value={day} on={setDay} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
