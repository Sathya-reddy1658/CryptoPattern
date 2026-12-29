"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";
import type { StoryWords } from "@/lib/ui/stories/first-buy";
import { useSeen } from "./use-seen";

/** Invented lines in the shape of the real list: shortened addresses and amounts. */
const lines = (() => {
  const rand = seeded(41);
  const set = "023456789acdefghjklmnpqrstuvwxyz";
  const pick = (n: number) => Array.from({ length: n }, () => set[Math.floor(rand() * set.length)]).join("");
  return Array.from({ length: 30 }, () => Array.from({ length: 6 }, () => `bc1q${pick(4)}…${pick(3)}  ${(rand() ** 5 * 40 + 0.0004).toFixed(4).padStart(8)}`).join("      ")).join("\n");
})();
/** Where the line of the app stands, as shares of the list. */
const [TX, TY] = [0.5, 0.62];

/** The public list, in the dark. A light follows your finger until it finds the line. */
export function List({ w }: { w: StoryWords["list"] }) {
  const box = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const seen = useSeen(box);
  const [found, setFound] = useState(false);
  const shine = (px: number, py: number) => {
    const r = lamp.current!.offsetWidth / 2;
    lamp.current!.style.transform = `translate(${px - r}px, ${py - r}px)`;
    lit.current!.style.transform = `translate(${r - px}px, ${r - py}px)`;
  };
  useEffect(() => {
    const el = box.current!;
    const place = () => (found ? shine(el.clientWidth * TX, el.clientHeight * TY) : shine(el.clientWidth * 0.22, el.clientHeight * 0.24));
    place();
    const size = new ResizeObserver(place);
    size.observe(el);
    return () => size.disconnect();
  }, [found]);
  useEffect(() => {
    if (!seen || found) return;
    if (!motionAllowed()) {
      const soon = setTimeout(() => setFound(true));
      return () => clearTimeout(soon);
    }
    // Nobody at the light: it wanders on its own, and after a while it finds the line by itself.
    let frame = 0;
    const from = performance.now();
    const roam = (t: number) => {
      if (held.current) return;
      const s = (t - from) / 1000;
      const near = Math.min(1, Math.max(0, (s - 7) / 1.6));
      const [bw, bh] = [box.current!.clientWidth, box.current!.clientHeight];
      const mix = (a: number, b: number) => a + (b - a) * near * near * (3 - 2 * near);
      shine(bw * mix(0.42 - 0.24 * Math.cos(s * 0.9), TX), bh * mix(0.3 + 0.1 * Math.sin(s * 1.7), TY));
      if (near === 1) setFound(true);
      else frame = requestAnimationFrame(roam);
    };
    frame = requestAnimationFrame(roam);
    return () => cancelAnimationFrame(frame);
  }, [seen, found]);
  const move = (e: PointerEvent) => {
    if (found) return;
    held.current = true;
    const b = box.current!.getBoundingClientRect();
    const [px, py] = [e.clientX - b.left, e.clientY - b.top];
    shine(px, py);
    if (Math.hypot((px - b.width * TX) * 0.6, py - b.height * TY) < 46) setFound(true);
  };
  return (
    <figure className="list" data-found={found}>
      <div ref={box} className="list-box" onPointerDown={move} onPointerMove={move}>
        <div role="img" aria-label={w.alt}>
          <pre aria-hidden>{lines}</pre>
          <div ref={lamp} className="list-lamp" aria-hidden>
            <div ref={lit}>
              <pre>{lines}</pre>
            </div>
          </div>
          <p className="list-row" aria-hidden style={{ left: `${TX * 100}%`, top: `${TY * 100}%` }}>
            {w.row}
          </p>
        </div>
      </div>
      <div className="needs-hand list-hand">
        <span>{w.hand}</span>
        <button type="button" className="link min-h-11" onClick={() => { held.current = true; setFound(true); }}>
          {w.show}
        </button>
      </div>
      <figcaption className="list-truth" aria-live="polite">
        <strong>{w.not}</strong>
        <span>{w.is}</span>
        <span>{w.copies}</span>
      </figcaption>
    </figure>
  );
}
