"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";
import { candles, falling, H, rising, spot, W, x, y, type LensWords } from "./lens";

/** What a beginner sees on a chart: lines, numbers and names without meaning. */
const wires = (() => {
  const rand = seeded(5);
  return Array.from({ length: 6 }, (_, k) => {
    let v = 70 + k * 66;
    return Array.from({ length: 17 }, (_, i) => `${i ? "L" : "M"}${i * 40} ${(v += (rand() - 0.5) * 120 - (v - 240) * 0.18).toFixed(0)}`).join("");
  });
})();
const NOISE: [string, number, number][] = [["RSI 43.2", 4, 15], ["MACD", 62, 7], ["EMA 200", 31, 19], ["0.618", 76, 27], ["OI +2.1%", 6, 36], ["VWAP", 50, 44], ["ATR", 84, 56], ["FVG", 23, 73], ["CVD −88", 56, 74], ["BOS?", 5, 84], ["20x", 82, 88], ["1h 4h 1D", 34, 91]];
/** Where the line rests. Labels that stand on the wrong side of it are hidden, so none is ever cut. */
const REST = 37;
const [BUY, WRONG, RIGHT] = [119.5, 110, 134];
const from = x(27);
const last = candles.length - 1;

/** One chart, twice: what you see today, and what you see after the course. The line between them is yours to pull. */
export function BeforeAfter({ words: w }: { words: LensWords }) {
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const place = useRef<(at: number) => void>(() => {});
  const taken = useRef(false);
  useEffect(() => {
    const el = box.current!;
    const names = [...el.querySelectorAll<HTMLElement>("[data-side]")];
    let edges: [number, number][] = [];
    let now = REST;
    const put = (at: number) => {
      now = Math.min(100, Math.max(0, at));
      el.style.setProperty("--at", String(now / 100));
      names.forEach((n, i) => (n.dataset.on = String(n.dataset.side === "before" ? edges[i][1] < now - 1 : edges[i][0] > now + 1.5)));
      range.current!.value = String(Math.round(now));
    };
    const measure = () => {
      const b = el.getBoundingClientRect();
      edges = names.map((n) => {
        const r = n.getBoundingClientRect();
        return [((r.left - b.left) / b.width) * 100, ((r.right - b.left) / b.width) * 100];
      });
      put(now);
    };
    place.current = put;
    measure();
    const size = new ResizeObserver(measure);
    size.observe(el);
    document.fonts.ready.then(measure);
    let frame = 0;
    if (motionAllowed()) {
      // One slow sweep shows that the line moves. Then it waits for a finger.
      const stops = [[0, REST], [700, REST], [2300, 88], [2900, 88], [4700, REST]];
      let start = 0;
      const sweep = (t: number) => {
        start ||= t;
        const k = stops.findIndex(([ms]) => ms > t - start);
        if (taken.current || k < 0) return;
        const [a, b] = [stops[k - 1], stops[k]];
        const p = (t - start - a[0]) / (b[0] - a[0]);
        put(a[1] + (b[1] - a[1]) * p * p * (3 - 2 * p));
        frame = requestAnimationFrame(sweep);
      };
      frame = requestAnimationFrame(sweep);
    }
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
    };
  }, []);
  const pull = (e: PointerEvent) => {
    if (e.type === "pointermove" && !e.buttons) return;
    const b = box.current!.getBoundingClientRect();
    taken.current = true;
    place.current(((e.clientX - b.left) / b.width) * 100);
  };
  const plan = [
    { p: RIGHT, c: "var(--up)", text: w.plan[0] },
    { p: BUY, c: "#fff", text: w.plan[1] },
    { p: WRONG, c: "var(--down-text)", text: w.plan[2] },
  ];
  return (
    <figure className="ba">
      <div ref={box} className="ba-box" style={{ "--at": REST / 100 } as CSSProperties} onPointerDown={(e) => { if (e.pointerType === "mouse") e.preventDefault(); pull(e); }} onPointerMove={pull}>
        <div role="img" aria-label={w.alt} className="ba-side ba-after">
          <svg viewBox={`0 0 ${W} ${H}`} className="ba-glow" aria-hidden>
            <path d={rising} fill="var(--up)" />
            <path d={falling} fill="var(--down)" />
          </svg>
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
            <defs>
              <linearGradient id="ba-win" x2={1}>
                <stop stopColor="#2bd48c" stopOpacity={0.05} />
                <stop offset={1} stopColor="#2bd48c" stopOpacity={0.3} />
              </linearGradient>
              <linearGradient id="ba-loss" x2={1}>
                <stop stopColor="#e34c66" stopOpacity={0.05} />
                <stop offset={1} stopColor="#e34c66" stopOpacity={0.34} />
              </linearGradient>
            </defs>
            <path d={[90, 98, 106, 114, 122, 130].map((p) => `M0 ${y(p)}H${W}`).join("")} stroke="#fff" strokeOpacity={0.055} />
            <rect x={from} y={y(RIGHT)} width={W - from} height={y(BUY) - y(RIGHT)} fill="url(#ba-win)" />
            <rect x={from} y={y(BUY)} width={W - from} height={y(WRONG) - y(BUY)} fill="url(#ba-loss)" />
            <path d={rising} fill="var(--up)" />
            <path d={falling} fill="var(--down)" />
            <path d={`M${from} ${y(RIGHT)}H${W}`} stroke="var(--up)" strokeWidth={2} />
            <path d={`M${from} ${y(BUY)}H${W}`} stroke="#fff" strokeWidth={2} />
            <path d={`M${from} ${y(WRONG)}H${W}`} stroke="var(--down-text)" strokeWidth={2} />
            <circle cx={x(last)} cy={y(candles[last].close)} r={5} fill="#fff" className="ba-tip" />
          </svg>
          {plan.map(({ p, c, text }) => (
            <b key={p} className="ba-plan" data-under={p === WRONG} data-side="after" data-on="true" style={{ ...(p === WRONG ? { ...spot(0, p), left: "99%" } : spot(26.3, p)), "--c": c } as CSSProperties}>
              {text}
            </b>
          ))}
        </div>
        <div className="ba-side ba-before" aria-hidden>
          <div>
            <svg viewBox={`0 0 ${W} ${H}`}>
              <path d={rising + falling} fill="#5e6270" />
              {wires.map((d, i) => (
                <path key={i} d={d} fill="none" stroke={["#5b6cff", "#c0459c", "#4d8f7a", "#a8743a", "#7d5ad6", "#4b88b8"][i]} strokeWidth={1.5} opacity={0.75} />
              ))}
            </svg>
          </div>
        </div>
        {NOISE.map(([word, l, t]) => (
          <span key={word} aria-hidden className="ba-noise" data-side="before" data-on={l + word.length * 2.6 < REST} style={{ left: `${l}%`, top: `${t}%` }}>
            {word}
          </span>
        ))}
        <span className="ba-line" aria-hidden>
          <i />
        </span>
        <b className="ba-name ba-today" data-side="before" data-on="true">{w.today}</b> <b className="ba-name ba-later" data-side="after" data-on="true">{w.later}</b>
        <input ref={range} type="range" min={0} max={100} defaultValue={REST} aria-label={w.drag} className="ba-range" onChange={(e) => { taken.current = true; place.current(+e.target.value); }} />
      </div>
      <figcaption>
        {w.look} <span>{w.example}</span>
      </figcaption>
    </figure>
  );
}
