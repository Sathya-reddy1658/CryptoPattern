"use client";

import type { CSSProperties } from "react";
import { candlePath } from "./kit/frame";
import { walkThrough } from "@/lib/ui/walk";

/** What each level adds to the chart, in a few words. The same order as the levels. */
export interface LensWords {
  today: string;
  later: string;
  drag: string;
  look: string;
  example: string;
  alt: string;
  limit: [string, string];
  won: [string, string];
  zone: string;
  plan: [string, string, string];
  shape: string;
  list: string[];
  crowd: string;
  review: string;
}

export const [W, H] = [640, 520];
export const candles = walkThrough([112, 97, 105, 92, 104, 93, 119, 112, 134], 4, 21);
const [LOW, HIGH] = [84, 139];
const slot = 600 / candles.length;
export const x = (i: number) => 14 + (i + 0.5) * slot;
export const y = (p: number) => 24 + ((HIGH - p) / (HIGH - LOW)) * 440;
const wide = slot * 0.6;
/** Place of a label, as shares of the picture. */
export const spot = (i: number, p: number): CSSProperties => ({ left: `${(x(i) / W) * 100}%`, top: `${(y(p) / H) * 100}%` });

const shape = (list: typeof candles) => list.map((c) => candlePath(x(candles.indexOf(c)), wide, 1.6, { high: y(c.high), low: y(c.low), open: y(c.open), close: y(c.close) })).join("");
export const [rising, falling] = [shape(candles.filter((c) => c.close >= c.open)), shape(candles.filter((c) => c.close < c.open))];
function Candles({ grey }: { grey: boolean }) {
  return grey ? (
    <path d={rising + falling} fill="#7b7f8e" />
  ) : (
    <>
      <path d={rising} fill="var(--up)" />
      <path d={falling} fill="var(--down)" />
    </>
  );
}
/** Chart paper with a price scale, like the charts people will really use. */
const grid = Array.from({ length: 10 }, (_, i) => 85 + i * 6);
function Paper() {
  return (
    <g>
      <path d={grid.map((p) => `M0 ${y(p)}H612`).join("") + Array.from({ length: 11 }, (_, i) => `M${i * 60 + 6} 10V${H - 6}`).join("")} stroke="#fff" strokeOpacity={0.07} strokeWidth={1} />
      {grid.map((p) => (
        <text key={p} x={640} y={y(p) + 5} fontSize={14} textAnchor="end" fill="#8b8f9c">
          {p}
        </text>
      ))}
    </g>
  );
}

/** One chart. `at` says how many levels you have done: each one adds what you can see now. */
export function Lens({ at, words: w }: { at: number; words: LensWords; }) {
  const on = (n: number) => ({ "data-on": at >= n });
  const say = (n: number) => ({ "data-on": at === n });
  const [e, s, t] = [119.5, 110, 134];
  return (
    <div className="lens" data-at={at} aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`}>
        <Paper />
        <g className="lens-layer" {...on(3)}>
          <rect x={x(2)} y={y(95)} width={612 - x(2)} height={y(90) - y(95)} fill="var(--sky-3)" opacity={0.16} />
          <path d={`M${x(2)} ${y(95)}H612M${x(2)} ${y(90)}H612`} stroke="var(--sky-3)" strokeWidth={1.4} />
        </g>
        <g className="lens-layer" {...on(4)}>
          <rect x={x(27)} y={y(t)} width={612 - x(27)} height={y(e) - y(t)} fill="var(--up)" opacity={0.12} />
          <rect x={x(27)} y={y(e)} width={612 - x(27)} height={y(s) - y(e)} fill="var(--down)" opacity={0.18} />
          <path d={`M${x(27)} ${y(e)}H612`} stroke="var(--gold)" strokeWidth={2} />
        </g>
        <g className="lens-grey" data-on={at < 2}>
          <Candles grey />
        </g>
        <g className="lens-color" data-on={at >= 2}>
          <Candles grey={false} />
        </g>
        <path className="lens-line" data-on={at === 3} pathLength={1} d={`M${x(11)} ${y(89)}L${x(22)} ${y(107)}L${x(30)} ${y(124)}`} stroke="#fff" strokeWidth={2} strokeDasharray="1" fill="none" />
        <g className="lens-layer" {...on(5)}>
          <path d={`M${x(22.3)} ${y(122)}L${x(28)} ${y(116.5)}M${x(22.3)} ${y(116.5)}L${x(28)} ${y(109.5)}`} stroke="var(--gold)" strokeWidth={2.4} strokeLinecap="round" />
        </g>
        <g className="lens-layer" {...on(7)}>
          <path d={candles.map((_, i) => `M${(x(i) - wide / 2).toFixed(1)} ${H - 8}h${wide.toFixed(1)}v${-(10 + ((i * 37) % 23) + i * 0.9).toFixed(1)}h${-wide.toFixed(1)}z`).join("")} fill="var(--sky-7)" opacity={0.6} />
        </g>
      </svg>
      <b className="lens-ticket" {...say(1)}>
        <small>{w.limit[0]}</small>
        {w.limit[1]}
      </b>{" "}
      <b className="lens-tag" {...say(2)} style={{ ...spot(20.5, 118), "--c": "var(--up)" } as CSSProperties}>
        {w.won[0]}
      </b>{" "}
      <b className="lens-tag" {...say(2)} style={{ ...spot(1.6, 115), "--c": "var(--down)" } as CSSProperties}>
        {w.won[1]}
      </b>{" "}
      <b className="lens-tag lens-below" {...say(3)} style={{ ...spot(9, 89.4), "--c": "var(--sky-3)" } as CSSProperties}>
        {w.zone}
      </b>
      {[t, e, s].map((p, i) => (
        <b key={p} className="lens-tag lens-end" {...say(4)} style={{ ...spot(26.6, p), "--c": ["var(--up)", "var(--gold)", "var(--down)"][i] } as CSSProperties}>
          {w.plan[i]}
        </b>
      ))}{" "}
      <b className="lens-tag" {...say(5)} style={{ ...spot(17, 127), "--c": "var(--gold)" } as CSSProperties}>
        {w.shape}
      </b>{" "}
      <span className="lens-list" {...say(6)}>
        {w.list.map((l, i) => (
          <span key={l} style={{ "--i": i } as CSSProperties}>
            {l}
          </span>
        ))}
      </span>{" "}
      <b className="lens-tag lens-below" {...say(7)} style={{ left: "3%", top: "86%", "--c": "var(--sky-7)" } as CSSProperties}>
        {w.crowd}
      </b>{" "}
      <b className="lens-stamp" {...say(8)}>
        {w.review}
      </b>
    </div>
  );
}
