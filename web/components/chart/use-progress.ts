"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { useMotionAllowed } from "@/lib/ui/motion";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Runs `paint(0..1)` as the element moves up the screen, so scrolling back plays it in reverse.
 * With `once` it plays by itself the first time it is seen, for charts that people come to read, not to scroll through.
 * Inside a `[data-reel]`, on a wide screen, it follows the words beside it (`[data-track]`) from their first line to their last.
 * `replay` plays it once by the clock. With animation off it paints the finished picture and stops.
 */
export function useProgress(el: RefObject<Element | null>, paint: (t: number) => void, { from = 0.88, to = 0.32, ms = 2600, once = false } = {}) {
  const moving = useMotionAllowed();
  const latest = useRef(paint);
  const started = useRef<number | null>(null);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (!moving) return latest.current(1);
    const words = node.closest("[data-reel]")?.querySelector("[data-track]");
    let frame = 0;
    let last = -1;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      let t: number;
      if (started.current !== null) {
        t = clamp((now - started.current) / ms);
        if (t === 1) started.current = null;
      } else if (once) {
        if (last === 1) return;
        if (node.getBoundingClientRect().top > window.innerHeight * 0.9) return;
        started.current = now;
        t = 0;
      } else if (words && window.innerWidth >= 1024) {
        const box = words.getBoundingClientRect();
        const h = window.innerHeight;
        t = clamp((h * 0.8 - box.top) / Math.max(h * 0.4, box.height * 0.85));
        if (last === 1 && t > 0.5) t = 1;
      } else {
        const box = node.getBoundingClientRect();
        const h = window.innerHeight;
        t = clamp((h * from - box.top) / Math.max(h * 0.2, h * (from - to)));
        // After a replay by hand, stay finished.
        if (last === 1 && t > 0.5) t = 1;
      }
      if (t !== last) latest.current((last = t));
    };
    const near = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(frame);
        if (e.isIntersecting) frame = requestAnimationFrame(loop);
      },
      { rootMargin: "15%" },
    );
    near.observe(node);
    return () => {
      near.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [el, moving, from, to, ms, once]);
  return useCallback(() => void (started.current = performance.now()), []);
}
