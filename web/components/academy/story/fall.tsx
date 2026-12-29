"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import type { StoryWords } from "@/lib/ui/stories/first-buy";

const LEFT = 1594;
const marks = [9000, 8000, 7000, 6000, 5000, 4000, 3000, 2000];

/** You fall as far as the price did: the page is the ruler. Only the top and the low are real points, so nothing is drawn between them. */
export function Fall({ w }: { w: StoryWords["fall"] }) {
  const box = useRef<HTMLDivElement>(null);
  const shaft = useRef<HTMLDivElement>(null);
  const sum = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current!;
    if (!motionAllowed()) return;
    el.dataset.live = "true";
    let frame = 0;
    const look = () => {
      frame = 0;
      const b = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -b.top / (b.height - innerHeight) / 0.9));
      // The bar is five screens long, and it slides up as you fall.
      shaft.current!.style.transform = `translateY(${-p * (shaft.current!.offsetHeight * 0.8406)}px)`;
      sum.current!.textContent = `₹${Math.round(10_000 - p * (10_000 - LEFT)).toLocaleString("en-IN")}`;
      el.dataset.end = String(p === 1);
      el.dataset.on = String(p > 0.02);
    };
    const soon = () => void (frame ||= requestAnimationFrame(look));
    look();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", soon);
      removeEventListener("resize", soon);
    };
  }, []);
  return (
    <div ref={box} className="fall">
      <div className="fall-pin">
        <div className="fall-shaft" ref={shaft} aria-hidden>
          <i />
          <b className="fall-top num">₹10,000</b>
          {marks.map((m) => (
            <span key={m} className="num" style={{ top: `${100 - m / 100}%` }}>₹{m.toLocaleString("en-IN")}</span>
          ))}
        </div>
        <p className="fall-sum shell" role="img" aria-label={w.alt}>
          <b ref={sum} className="num" aria-hidden>₹{LEFT.toLocaleString("en-IN")}</b> <span aria-hidden>{w.left}</span>
        </p>
        <p className="needs-hand fall-go shell" aria-hidden>{w.go} ↓</p>
        <div className="fall-end shell">
          <p>{w.when}</p>
          <p>{w.after}</p>
        </div>
      </div>
    </div>
  );
}
