"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { StoryWords } from "@/lib/ui/stories/first-buy";

const COINS = 50;
const COSTS = 15;
const TAX = 0.312;
const y = (price: number) => 150 - (price - 100) * 11;
const inr = (n: number) => `₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;

/** One trade. You pull the price, and see what is left after costs and tax. */
export function Both({ w }: { w: StoryWords["both"] }) {
  const [price, setPrice] = useState(100);
  const svg = useRef<SVGSVGElement>(null);
  const gross = (price - 100) * COINS;
  const tax = Math.max(0, gross) * TAX;
  const net = Math.round(gross - COSTS - tax);
  const pull = (e: PointerEvent) => {
    if (!e.buttons) return;
    const b = svg.current!.getBoundingClientRect();
    const at = ((e.clientY - b.top) / b.height) * 300;
    setPrice(Math.min(110, Math.max(90, Math.round((100 + (150 - at) / 11) * 2) / 2)));
  };
  const color = net >= 0 ? "var(--up)" : "var(--down-text)";
  const end = y(price);
  return (
    <figure className="both">
      <div className="both-sum" aria-live="polite">
        <p>{net >= 0 ? w.keep : w.lose}</p>
        <b className="num" style={{ color }}>{inr(net)}</b>
        <ol className="num">
          <li>{w.parts[0]}<span>{gross < 0 ? "−" : gross ? "+" : ""}{inr(gross)}</span></li>
          <li>{w.parts[1]}<span>−{inr(COSTS)}</span></li>
          <li>{w.parts[2]}<span>{tax ? `−${inr(tax)}` : "₹0"}</span></li>
        </ol>
      </div>
      <div className="both-chart">
        <svg ref={svg} viewBox="0 0 400 300" role="img" aria-label={w.alt}>
          <defs>
            <linearGradient id="both-fill" x2={1}>
              <stop stopColor={net >= 0 ? "#2bd48c" : "#e34c66"} stopOpacity={0} />
              <stop offset={1} stopColor={net >= 0 ? "#2bd48c" : "#e34c66"} stopOpacity={0.42} />
            </linearGradient>
          </defs>
          <path d={[90, 95, 105, 110].map((p) => `M0 ${y(p)}H345`).join("")} stroke="#fff" strokeOpacity={0.07} />
          <path d={`M0 ${y(100)}H345`} stroke="#fff" strokeOpacity={0.4} strokeDasharray="3 5" />
          {[110, 100, 90].map((p) => (
            <text key={p} x={400} y={y(p) + 6} textAnchor="end" fontSize={17} fill="#a9adba">₹{p}</text>
          ))}
          <path d={`M60 ${y(100)}C150 ${y(100)} 190 ${end} 300 ${end}V${y(100)}Z`} fill="url(#both-fill)" />
          <path d={`M0 ${y(100)}H60C150 ${y(100)} 190 ${end} 300 ${end}`} fill="none" stroke={color} strokeWidth={3.5} />
        </svg>
        <span className="both-knob" aria-hidden style={{ top: `${(end / 300) * 100}%` }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pull(e); }} onPointerMove={pull}>
          ↕
        </span>
      </div>
      <label className="both-hand">
        <span>
          {w.hand} <b className="num">₹{price}</b>
        </span>
        <input type="range" min={90} max={110} step={0.5} value={price} aria-valuetext={`₹${price}. ${net >= 0 ? w.keep : w.lose} ${inr(net)}`} onChange={(e) => setPrice(+e.target.value)} className="slider slider-big w-full" />
      </label>
      <figcaption>
        <strong>{w.end}</strong> {w.why}
      </figcaption>
    </figure>
  );
}
