"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/lib/ui/motion";

const GLYPHS = "▮▯▪◆0123456789+-%";

/** A label that decodes itself the first time it is seen. */
export function Scramble({ text, className }: { text: string; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const real = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    const words = real.current;
    if (!node || !words || !motionAllowed()) return;
    const done = () => {
      clearInterval(timer);
      node.textContent = "";
      words.style.opacity = "";
    };
    let timer = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      let step = 0;
      words.style.opacity = "0";
      timer = window.setInterval(() => {
        step += 0.7;
        node.textContent = [...text].map((c, i) => (c === " " || i < step ? c : GLYPHS[(i * 7 + Math.floor(step * 3)) % GLYPHS.length])).join("");
        if (step >= text.length) done();
      }, 35);
    });
    seen.observe(node);
    return () => {
      seen.disconnect();
      done();
    };
  }, [text]);
  return (
    <p className={`eyebrow ${className ?? ""}`}>
      {/* The real words hold the space, so the page never moves while the copy on top is decoding. */}
      <span className="relative block">
        <span ref={real}>{text}</span>
        <span ref={el} aria-hidden className="absolute inset-0 overflow-hidden" />
      </span>
    </p>
  );
}
