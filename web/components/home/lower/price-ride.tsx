"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { HomeWords } from "@/lib/ui/home-words";
import { placeOf } from "@/lib/ui/place";
import { seeded } from "@/lib/ui/random";
import { clamp01, mix, ramp, smooth } from "@/lib/ui/trade";
import { useMoving, useScrub } from "./scrub";

const [STOP, ENTRY] = [58_800, 60_000];
const TARGETS = [61_200, 62_400, 64_200];
const LAST = TARGETS[2];
/** The scale: close in on entry and stop first, then far enough out for all three targets. */
const NEAR = [58_350, 60_750];
const FAR = [57_900, 65_000];
const [SIZE, FEES] = [22_700, 0.002];
/** Where the price is while the page scrolls: up to the entry, down close to the stop, then to the targets, then over to the visitor. */
const ROAD: [number, number][] = [[0, 59_250], [0.08, 59_500], [0.17, 60_000], [0.26, 60_350], [0.4, STOP], [0.499, STOP], [0.5, 60_050], [0.58, 61_200], [0.64, 61_000], [0.72, 62_400], [0.77, 62_200], [0.86, 64_200], [0.94, 60_700], [1, 60_700]];
const roadAt = (t: number) => {
  const i = Math.max(1, ROAD.findIndex(([at]) => at >= t));
  const [[a, from], [b, to]] = [ROAD[i - 1], ROAD[i]];
  return from + (to - from) * smooth(ramp(t, a, b));
};
const TURN = 0.5;
const HAND = 0.89;
/** The plan sells half at the first target and a quarter at each of the next two. */
const PARTS = [0.5, 0.25, 0.25];
const beatAt = (t: number) => (t < 0.24 ? 0 : t < TURN ? 1 : t < HAND ? 2 : 3);
const POINTS = 90;
const rand = seeded(77);
/** Small moves of a real market, so the line never looks like stairs. */
const shake = Array.from({ length: 211 }, () => (rand() - 0.5) * 150);
const start = Array.from({ length: POINTS }, (_, i) => 59_250 + Math.sin(i / 7) * 260 + (rand() - 0.5) * 240);

/** One trade, told by its price. The scroll moves it past each line; then the handle belongs to the visitor. */
export function PriceRide({ words: w, example }: { words: HomeWords["signal"]; example: string }) {
  const [beat, setBeat] = useState(3);
  const [price, setPrice] = useState(60_700);
  const [zoom, setZoom] = useState(1);
  const [sold, setSold] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const trace = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const moving = useMoving();
  /** `own` is true from the moment somebody takes the handle until they scroll on. */
  const live = useRef({ price: 60_700, own: false, held: false, at: 0, zoom: 1, count: 0, past: start });

  const low = mix(NEAR[0], FAR[0], zoom);
  const high = mix(NEAR[1], FAR[1], zoom);
  const top = (v: number) => (1 - (v - low) / (high - low)) * 100;
  const show = (v: number) => {
    live.current.price = v;
    setPrice(Math.round(v / 10) * 10);
  };
  useScrub(root, moving, ({ pin }) => {
    const l = live.current;
    if (l.held || (l.own && Math.abs(pin - l.at) < 0.04)) return;
    l.own = false;
    // The stop ended the first trade. What follows is another day, so the line starts afresh.
    // The visitor's own turn starts afresh too.
    if (l.at < TURN !== pin < TURN || (l.at < HAND) !== (pin < HAND)) l.past = start;
    l.at = pin;
    // Counted from the price as it is shown, so the words and the number always agree.
    const best = Math.max(roadAt(pin), ...ROAD.filter(([at]) => at >= TURN && at <= pin).map(([, v]) => v));
    setSold(pin < TURN ? 0 : TARGETS.filter((t) => Math.round(best / 10) * 10 >= t).length);
    l.zoom = smooth(ramp(pin, 0.46, 0.56));
    setZoom(l.zoom);
    show(roadAt(pin));
    setBeat(beatAt(pin));
  });
  // The line behind the handle keeps being written while the section is on the screen.
  useEffect(() => {
    let last = 0;
    let old = "";
    const draw = () => {
      const { past, zoom } = live.current;
      const low = mix(NEAR[0], FAR[0], zoom);
      const high = mix(NEAR[1], FAR[1], zoom);
      const top = (v: number) => (1 - (v - low) / (high - low)) * 100;
      const d = past.map((p, i) => `${i ? "L" : "M"}${((i / (POINTS - 1)) * 100).toFixed(2)} ${top(p).toFixed(2)}`).join("");
      if (d === old) return;
      old = d;
      trace.current?.setAttribute("d", d);
      area.current?.setAttribute("d", `${d}L100 ${top(ENTRY)}L0 ${top(ENTRY)}z`);
    };
    const tick = (seconds: number) => {
      const box = root.current && placeOf(root.current);
      if (!box || box.top > window.innerHeight || box.bottom < 0) return;
      const l = live.current;
      if (moving && seconds - last > 0.07) {
        last = seconds;
        l.count++;
        l.past = [...l.past.slice(1, -1), l.price + shake[l.count % shake.length] * mix(0.8, 1.7, l.zoom), l.price];
      }
      l.past[POINTS - 1] = l.price;
      draw();
    };
    draw();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [moving]);

  const take = (v: number) => {
    live.current.own = true;
    live.current.zoom = 1;
    setZoom(1);
    setBeat(3);
    show(Math.min(64_600, Math.max(58_200, v)));
  };
  const pull = (e: PointerEvent) => {
    const box = chart.current?.getBoundingClientRect();
    if (live.current.held && box) take(low + (1 - (e.clientY - box.top) / box.height) * (high - low));
  };
  const bought = beat > 0 || price >= ENTRY - 20;
  const out = bought && price <= STOP;
  const done = price >= LAST;
  const at = Math.min(LAST, Math.max(STOP, price));
  const planned = beat === 2 ? TARGETS.reduce((sum, t, i) => sum + PARTS[i] * (i < sold ? t : at), 0) : at;
  const result = bought ? Math.round(SIZE * (planned / ENTRY - 1 - FEES)) : 0;
  const lean = bought ? (price - ENTRY) / (price > ENTRY ? LAST - ENTRY : ENTRY - STOP) : 0;
  const lines = [
    ...TARGETS.map((v, i) => ({ v, tone: "var(--up)", name: w.sell[i], term: `TP${i + 1}`, from: 2 })),
    { v: ENTRY, tone: "var(--gold)", name: w.in, term: w.inTerm, from: 0 },
    { v: STOP, tone: "var(--down-text)", name: w.out, term: w.outTerm, from: 1 },
  ];
  return (
    <div ref={root} data-moving={moving} className="price-ride" style={{ "--win": clamp01(lean).toFixed(3), "--lose": clamp01(-lean).toFixed(3) } as CSSProperties}>
      <div className="price-screen">
        <div aria-hidden className="price-light" />
        <div className="shell price-words">
          <ol>
            {w.beats.map((b, i) => (
              <li key={b.big} data-on={beat === i} style={{ "--tone": ["var(--gold)", "var(--down-text)", "var(--up)", "#fff"][i] } as CSSProperties}>
                <h3 className="price-big">
                  {b.big.split(/(?<=\?) /).map((part) => (
                    <span key={part}>{part} </span>
                  ))}
                </h3>
                <p className="mt-3 max-w-[31ch] text-lg leading-snug md:text-xl">{b.text}</p>
                {b.term && <p className="price-term">{b.term}</p>}
              </li>
            ))}
          </ol>
          <div className="price-money num">
            <p className="text-base font-semibold">{w.bet}</p>
            <p className={`display price-sum ${result > 0 ? "text-up" : result < 0 ? "text-[var(--down-text)]" : ""}`}>
              {result > 0 ? "+" : result < 0 ? "−" : ""}₹{Math.abs(result).toLocaleString("en-IN")}
            </p>
            <p className="min-h-[3em] max-w-[30ch] text-base font-semibold" aria-live={beat === 3 ? "polite" : "off"}>
              {!bought ? w.waiting : beat === 0 ? w.bought : beat === 2 ? w.parts[sold] : out ? w.stopped : done ? w.done : w.now}
            </p>
          </div>
        </div>
        <div ref={chart} className="price-chart num" onPointerMove={pull}>
          <span aria-hidden className="price-zone price-zone-up" data-on={beat >= 2} style={{ bottom: `${100 - top(TARGETS[0])}%` }} />
          <span aria-hidden className="price-zone price-zone-down" data-on={beat >= 1} style={{ top: `${top(STOP)}%` }} />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="price-trace">
            <path ref={area} className="price-area" />
            <path ref={trace} className="price-line" vectorEffect="non-scaling-stroke" />
          </svg>
          {lines.map((l) => (
            <p key={l.v} className="price-level" data-on={beat >= l.from} style={{ top: `${top(l.v)}%`, "--tone": l.tone } as CSSProperties}>
              <span>
                <strong>{l.name}</strong> <em>{l.term}</em> ${l.v.toLocaleString("en-US")}
              </span>
            </p>
          ))}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            className={`price-grip ${beat === 3 ? "price-grip-call" : ""}`}
            style={{ top: `${top(price)}%` }}
            onPointerDown={(e) => {
              live.current.held = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={() => void (live.current.held = false)}
            onPointerCancel={() => void (live.current.held = false)}
          >
            <span>↕</span>
            <b>
              <small>{w.price}</small>
              ${price.toLocaleString("en-US")}
            </b>
          </button>
        </div>
        <div className="shell price-foot">
          <label className="flex min-w-0 flex-1 max-lg:basis-full items-center gap-4 text-lg font-semibold">
            <span className="shrink-0">{w.drag}</span>
            <input type="range" min={58_200} max={64_600} step={50} value={price} onChange={(e) => take(+e.target.value)} className="slider w-full" />
          </label>
          <p className="price-note">
            <span className="tag tag-example">{example}</span> {w.jump}
          </p>
        </div>
      </div>
    </div>
  );
}
