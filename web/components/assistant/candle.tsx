"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** Where the price rests, one after the other. */
const REST = [0.52, 0.6, 0.47, 0.56, 0.42];

/**
 * The helper: one candle with a lit price inside. The price moves a little now and then, rises when someone comes near,
 * runs up and down while an answer is on its way, and fills the candle while the answer is being written.
 */
export function Candle({ state = "rest", className = "" }: { state?: "rest" | "near" | "thinking" | "answering"; className?: string }) {
  const candle = useRef<SVGSVGElement>(null);
  // One short move at a time. An endless animation would keep the browser drawing also while nothing changes.
  useEffect(() => {
    let step = 0;
    const move = setInterval(() => {
      if (document.hidden || !candle.current?.getClientRects().length || !motionAllowed()) return;
      candle.current.style.setProperty("--rest", String(REST[++step % REST.length]));
    }, 5000);
    return () => clearInterval(move);
  }, []);
  return (
    <svg ref={candle} viewBox="0 0 48 64" aria-hidden className={`candle candle-${state} ${className}`}>
      <defs>
        <linearGradient id="candle-fire" x1="0" y1="1" x2="0" y2="0">
          <stop stopColor="#c4490c" />
          <stop offset="1" stopColor="#ffc53d" />
        </linearGradient>
        <radialGradient id="candle-glow">
          <stop stopColor="#ffb52e" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="candle-glow" cx="24" cy="32" rx="24" ry="32" fill="url(#candle-glow)" />
      <path d="M24 2v10M24 52v10" stroke="#ffd977" strokeWidth="1.5" />
      <path d="M15 12h18v40H15z" fill="#0d0a06" stroke="#ffc53d" strokeWidth="1.25" />
      <path className="candle-fill" d="M17 14h14v36H17z" fill="url(#candle-fire)" />
      <path className="candle-price" d="M9 14h30" stroke="#fff3cc" strokeWidth="1.5" />
    </svg>
  );
}
