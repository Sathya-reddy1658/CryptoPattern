"use client";

import { useEffect, useRef } from "react";

export interface Stop {
  id: string;
  name: string;
  /** Share of the longest part, 0 to 1: long parts are tall candles. */
  size: number;
}

/** The lesson as a small chart down the side. Every part is a candle that fills while you read it. */
export function Rail({ stops, label }: { stops: Stop[]; label: string }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const line = window.innerHeight * 0.5;
      const tops = stops.map((s) => document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity);
      const end = document.querySelector("[data-read-end]")?.getBoundingClientRect().top ?? Infinity;
      stops.forEach((_, i) => {
        const el = list.current?.children[i] as HTMLElement | undefined;
        if (!el) return;
        const to = tops[i + 1] ?? end;
        const read = Math.min(1, Math.max(0, (line - tops[i]) / Math.max(1, to - tops[i])));
        el.style.setProperty("--read", read.toFixed(3));
        el.dataset.here = String(read > 0 && read < 1);
      });
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [stops]);
  return (
    <nav aria-label={label} className="rail">
      <ol ref={list}>
        {stops.map((s) => (
          <li key={s.id} style={{ height: `${(2.4 + s.size * 3.4).toFixed(2)}rem` }}>
            <a href={`#${s.id}`}>
              <span>{s.name}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
