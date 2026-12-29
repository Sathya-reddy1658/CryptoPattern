"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useDevice } from "@/lib/ui/capable";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { Scene } from "./engine";

interface Props<I> {
  /** Fetches the scene after the page has painted, so the picture never holds up a form or a number. */
  load: () => Promise<new () => Scene<I>>;
  input: I;
  className?: string;
  /** Room for this many boxes. A candle is two. */
  max?: number;
  onPick?: (id: string | null) => void;
  /** Labels in the room: elements with data-pin="name". They hold real text, so they stay sharp and can be translated. */
  children?: ReactNode;
}

/** One picture of glowing candles. Decoration for screen readers: everything it says is also written on the page. */
export function GlowScene<I>({ load, input, className = "", max = 200, onPick, children }: Props<I>) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ set: (input: I) => void; pick: (x: number, y: number) => string | null } | null>(null);
  const latest = useRef(input);
  const device = useDevice();
  const moving = useMotionAllowed();

  useEffect(() => {
    latest.current = input;
    live.current?.set(input);
  }, [input]);

  useEffect(() => {
    const box = root.current;
    const surface = canvas.current;
    if (!device?.webgl || !box || !surface) return;
    let gone = false;
    let stop = () => {};
    const start = async () => {
      const [{ Glow }, SceneClass] = await Promise.all([import("./engine"), load()]);
      if (gone) return;
      const glow = new Glow(surface, max, !moving ? 0 : device.light ? 50 : 130);
      const scene = new SceneClass();
      const aim = { x: 0, y: 0 };
      let seen = true;
      let request = 0;
      let last = 0;
      let time = 0;
      const pins = new Map([...box.querySelectorAll<HTMLElement>("[data-pin]")].map((el) => [el.dataset.pin!, el]));
      const draw = (now: number) => {
        request = 0;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        if (moving) time += dt;
        glow.begin();
        scene.frame(glow, {
          time,
          dt,
          still: !moving,
          aim,
          pin: (name, x, y, z, show = true) => {
            let el = pins.get(name);
            if (!el?.isConnected) {
              el = box.querySelector<HTMLElement>(`[data-pin="${name}"]`) ?? undefined;
              if (!el) return;
              pins.set(name, el);
            }
            const s = glow.spot(x, y, z);
            const half = el.offsetWidth / 2 + 6;
            const left = Math.max(half, Math.min(glow.width - half, s.x));
            el.style.transform = `translate(${left.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
            el.style.opacity = show && s.far > 0 ? "1" : "0";
          },
        });
        glow.end(time);
        surface.style.opacity = "1";
        if (moving && seen && !document.hidden) request = requestAnimationFrame(draw);
      };
      const wake = () => {
        if (!request && seen && !document.hidden) {
          last = 0;
          request = requestAnimationFrame(draw);
        }
      };
      const size = () => {
        glow.resize(box.clientWidth, box.clientHeight, Math.min(window.devicePixelRatio || 1, device.light ? 1.5 : 1.75));
        wake();
      };
      const watchSize = new ResizeObserver(size);
      const watchView = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        wake();
      });
      const point = (e: globalThis.PointerEvent) => {
        aim.x = (e.clientX / window.innerWidth) * 2 - 1;
        aim.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      const lost = (e: Event) => {
        e.preventDefault();
        seen = false;
        surface.style.opacity = "0";
      };
      scene.set(latest.current);
      live.current = {
        set: (next) => {
          scene.set(next);
          wake();
        },
        pick: (x, y) => scene.pick?.(glow, x, y) ?? null,
      };
      watchSize.observe(box);
      watchView.observe(box);
      if (moving) window.addEventListener("pointermove", point, { passive: true });
      document.addEventListener("visibilitychange", wake);
      surface.addEventListener("webglcontextlost", lost);
      size();
      stop = () => {
        cancelAnimationFrame(request);
        watchSize.disconnect();
        watchView.disconnect();
        window.removeEventListener("pointermove", point);
        document.removeEventListener("visibilitychange", wake);
        surface.removeEventListener("webglcontextlost", lost);
        live.current = null;
      };
    };
    // Without the picture the page still says everything.
    const timer = setTimeout(() => void start().catch(() => {}), 60);
    return () => {
      gone = true;
      clearTimeout(timer);
      stop();
    };
  }, [device, moving, load, max]);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (!onPick) return;
    const r = e.currentTarget.getBoundingClientRect();
    onPick(live.current?.pick(e.clientX - r.left, e.clientY - r.top) ?? null);
  };
  return (
    <div ref={root} aria-hidden className={`glow-scene ${className}`} onPointerMove={onPick && pick} onPointerDown={onPick && pick} onPointerLeave={onPick && (() => onPick(null))}>
      <canvas ref={canvas} />
      {children}
    </div>
  );
}
