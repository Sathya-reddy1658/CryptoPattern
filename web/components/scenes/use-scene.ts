"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useDevice } from "@/lib/ui/capable";
import { useMotionAllowed } from "@/lib/ui/motion";

/** A 3D picture that draws one frame at a time when it is asked to. */
export interface Scene {
  resize(width: number, height: number): void;
  /** `seconds` since the last frame. 0 means: draw a still picture. */
  frame(seconds: number): void;
  dispose(): void;
}
export type MakeScene<T extends Scene> = (canvas: HTMLCanvasElement, light: boolean) => T;

/**
 * Loads a 3D scene when it is near the screen, runs it only while it can be seen, and frees it afterwards.
 * Without 3D, or on a phone with very little memory, nothing is loaded and `ready` stays false: draw a still picture behind it.
 */
export function useScene<T extends Scene>(canvas: RefObject<HTMLCanvasElement | null>, load: () => Promise<MakeScene<T>>) {
  const device = useDevice();
  const moving = useMotionAllowed();
  const scene = useRef<T | null>(null);
  const loader = useRef(load);
  const [ready, setReady] = useState(false);
  const usable = Boolean(device?.webgl) && ((typeof navigator !== "undefined" && (navigator as { deviceMemory?: number }).deviceMemory) || 8) > 2;

  useEffect(() => {
    const el = canvas.current;
    if (!el || !usable || !device) return;
    let gone = false;
    let frame = 0;
    let before = 0;
    let seen = false;
    let asked = false;
    const draw = (now: number) => {
      frame = 0;
      if (gone || !scene.current) return;
      scene.current.frame(moving ? Math.min(0.05, before ? (now - before) / 1000 : 0.016) : 0);
      before = now;
      if (moving && seen && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      before = 0;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const fit = () => {
      if (!scene.current || !el.clientWidth) return;
      scene.current.resize(el.clientWidth, el.clientHeight);
      wake();
    };
    const start = async () => {
      try {
        // On a slow line the fonts go first, or the headline would wait for the 3D code.
        await Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 4000))]);
        if (gone) return;
        const make = await loader.current();
        if (gone) return;
        scene.current = make(el, device.light);
        fit();
        setReady(true);
      } catch {
        // The still picture stays.
      }
    };
    let idle = 0;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || asked) return;
        asked = true;
        // The words paint first.
        idle = window.setTimeout(() => void start(), 120);
      },
      { rootMargin: "60% 0px" },
    );
    const shown = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) wake();
    });
    const lost = (e: Event) => {
      e.preventDefault();
      setReady(false);
    };
    const size = new ResizeObserver(fit);
    near.observe(el);
    shown.observe(el);
    size.observe(el);
    el.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", wake);
    return () => {
      gone = true;
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      near.disconnect();
      shown.disconnect();
      size.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", wake);
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, [canvas, device, usable, moving]);

  /** Draws once more, for changes made while animation is off. */
  const redraw = () => {
    if (!moving) scene.current?.frame(0);
  };
  return { scene, ready, moving, redraw };
}
