"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { walkThrough } from "@/lib/ui/walk";
import { candlePath } from "../kit/frame";

/** The Bitcoin chart of the story, in lakh rupees. It is cut at the left on narrow screens, never at the right, where the price is. */
const [W, H, PITCH] = [2000, 560, 17];
const past = walkThrough([75.6, 76.9, 76.1, 77.4, 76.6, 78.1, 76.4, 77.2, 76.2, 77.6, 77.1, 78.5, 78, 79.2], 8, 9);
const LIVE = 1850;
const x = (i: number) => LIVE - (past.length - i) * PITCH;
export const tapeY = (lakh: number) => 215 + ((80 - lakh) / 5) * 300;
const wide = PITCH * 0.62;
const draw = (up: boolean) => past.map((c, i) => (c.close >= c.open === up ? candlePath(x(i), wide, 1.6, { high: tapeY(c.high), low: tapeY(c.low), open: tapeY(c.open), close: tapeY(c.close) }) : "")).join("");
const [rising, falling] = [draw(true), draw(false)];
const OPEN = past[past.length - 1].close;
export const START = 79.61;
const live = (lakh: number, high: number) => candlePath(LIVE, wide, 1.6, { high: tapeY(high), low: tapeY(Math.min(OPEN, lakh)), open: tapeY(OPEN), close: tapeY(lakh) });
export const rupees = (lakh: number) => `₹${(Math.round(lakh * 1000) * 100).toLocaleString("en-IN")}`;

export interface TapeHandle {
  /** Moves the last price, in lakh rupees. */
  put: (lakh: number) => void;
}

/** A chart that breathes: the last candle moves, everything before it stands still. */
export function Tape({ ref, alt, coin, bought, start = START }: { ref?: Ref<TapeHandle>; alt: string; coin: string; /** Words beside the line at the price you paid. */ bought?: string; start?: number; }) {
  const bar = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const price = useRef<HTMLElement>(null);
  const top = useRef(start);
  const put = (lakh: number) => {
    top.current = Math.max(top.current, lakh);
    const d = live(lakh, top.current);
    const color = lakh >= OPEN ? "var(--up)" : "var(--down)";
    for (const el of [bar.current!, glow.current!]) {
      el.setAttribute("d", d);
      el.setAttribute("fill", color);
    }
    line.current!.style.transform = `translateY(${(tapeY(lakh) / H) * 100}%)`;
    price.current!.textContent = rupees(lakh);
  };
  useImperativeHandle(ref, () => ({ put }));
  useEffect(() => {
    top.current = start;
  }, [start]);
  return (
    <div className="tape">
      <div className="tape-move" role="img" aria-label={alt}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMin slice" className="tape-glow" aria-hidden>
          <path d={rising} fill="var(--up)" />
          <path d={falling} fill="var(--down)" />
          <path ref={glow} d={live(start, start)} fill="var(--up)" />
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMin slice" aria-hidden>
          <path d={[75, 76, 77, 78, 79, 80, 81].map((p) => `M0 ${tapeY(p)}H${W}`).join("")} stroke="#fff" strokeOpacity={0.05} />
          <path d={rising} fill="var(--up)" />
          <path d={falling} fill="var(--down)" />
          <path ref={bar} d={live(start, start)} fill="var(--up)" />
        </svg>
      </div>
      {bought && (
        <div className="tape-paid" style={{ transform: `translateY(${(tapeY(80) / H) * 100}%)` }}>
          <span>{bought}</span>
        </div>
      )}
      <div ref={line} className="tape-line" style={{ transform: `translateY(${(tapeY(start) / H) * 100}%)` }}>
        <p>
          <small>{coin}</small>
          <b ref={price} className="num">
            {rupees(start)}
          </b>
        </p>
      </div>
    </div>
  );
}
