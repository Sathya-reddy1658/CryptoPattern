"use client";

import { useEffect, useRef } from "react";
import { motionAllowed } from "@/lib/ui/motion";

const GLYPHS = "▮▯▪◆0123456789+-%";

/** A label that decodes itself the first time it is seen. */
export function Scramble({ text, className }: { text: string; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || !motionAllowed()) return;
    let timer = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      let step = 0;
      timer = window.setInterval(() => {
        step += 0.7;
        node.textContent = [...text].map((c, i) => (c === " " || i < step ? c : GLYPHS[(i * 7 + Math.floor(step * 3)) % GLYPHS.length])).join("");
        if (step >= text.length) clearInterval(timer);
      }, 35);
    });
    seen.observe(node);
    return () => {
      seen.disconnect();
      clearInterval(timer);
      node.textContent = text;
    };
  }, [text]);
  return (
    <p className={`eyebrow ${className ?? ""}`}>
      <span className="sr-only">{text}</span>
      <span ref={el} aria-hidden>
        {text}
      </span>
    </p>
  );
}
