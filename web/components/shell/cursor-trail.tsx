"use client";

import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/lib/ui/motion";

/** Small candles left behind by a mouse. Draws nothing on touch screens and stops when the mouse rests. */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);
  const moving = useMotionAllowed();
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen || !moving || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let sparks: { x: number; y: number; h: number; up: boolean; born: number }[] = [];
    let frame = 0;
    let last = { x: 0, y: 0 };
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number) => {
      pen.clearRect(0, 0, innerWidth, innerHeight);
      sparks = sparks.filter((s) => now - s.born < 650);
      for (const s of sparks) {
        const age = (now - s.born) / 650;
        const h = s.h * (1 - age * 0.6);
        pen.globalAlpha = (1 - age) * 0.7;
        pen.fillStyle = s.up ? "#19f58c" : "#ff4a68";
        pen.fillRect(s.x - 0.5, s.y - h, 1, h * 2);
        pen.fillRect(s.x - 2.5, s.y - h / 2, 5, h);
      }
      frame = sparks.length ? requestAnimationFrame(draw) : 0;
    };
    const move = (e: PointerEvent) => {
      const [dx, dy] = [e.clientX - last.x, e.clientY - last.y];
      if (e.pointerType !== "mouse" || Math.hypot(dx, dy) < 26) return;
      last = { x: e.clientX, y: e.clientY };
      sparks.push({ ...last, h: 5 + Math.min(12, Math.abs(dy) * 0.25), up: dy <= 0, born: performance.now() });
      if (!frame) frame = requestAnimationFrame(draw);
    };
    fit();
    addEventListener("resize", fit);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", fit);
      removeEventListener("pointermove", move);
    };
  }, [moving]);
  return <canvas ref={ref} aria-hidden className="cursor-trail size-full" />;
}
