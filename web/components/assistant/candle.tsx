"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** The helper: a small gold candle. It blinks now and then, looks up when someone comes near, and thinks with its wick. */
export function CandleFace({ near = false, thinking = false, className = "" }: { near?: boolean; thinking?: boolean; className?: string }) {
  const eyes = useRef<SVGGElement>(null);
  // One short animation per blink. An endless one would keep the browser drawing also while the eyes are still.
  useEffect(() => {
    const blink = setInterval(() => {
      if (document.hidden || !eyes.current?.getClientRects().length || !motionAllowed()) return;
      eyes.current.animate([{ transform: "none" }, { transform: "scaleY(0.08)" }, { transform: "none" }], 320);
    }, 6500);
    return () => clearInterval(blink);
  }, []);
  return (
    <svg viewBox="0 0 48 64" aria-hidden className={`candle ${near ? "candle-near" : ""} ${thinking ? "candle-thinking" : ""} ${className}`}>
      <defs>
        <linearGradient id="candle-front" x1="0" x2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset=".55" stopColor="#ffc53d" />
          <stop offset="1" stopColor="#e2951a" />
        </linearGradient>
      </defs>
      <path className="candle-wick" d="M22 1h4v14h-4z" fill="#ffd977" />
      <path d="M22 52h4v11h-4z" fill="#ffd977" />
      <path d="M38 13l6-5v40l-6 6z" fill="#9a5c08" />
      <path d="M6 13l6-5h32l-6 5z" fill="#fff3cc" />
      <path d="M6 13h32v41H6z" fill="url(#candle-front)" />
      <g ref={eyes} className="candle-eyes" fill="#1d1000">
        <rect x="13" y="25" width="6" height="11" rx="3" />
        <rect x="25" y="25" width="6" height="11" rx="3" />
        <circle cx="17" cy="28.5" r="1.6" fill="#fff" />
        <circle cx="29" cy="28.5" r="1.6" fill="#fff" />
      </g>
      <path d="M18 42q4 3.5 8 0" stroke="#1d1000" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
