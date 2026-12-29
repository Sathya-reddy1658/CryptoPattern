"use client";

import gsap from "gsap";
import { useEffect, useEffectEvent, type RefObject } from "react";
import { useDevice } from "@/lib/ui/capable";
import { useMotionAllowed } from "@/lib/ui/motion";
import { follow, placeOf } from "@/lib/ui/place";
import { clamp01 } from "@/lib/ui/trade";

/** True once the page is interactive and motion is allowed. Until then every section is a plain, complete page. */
export function useMoving() {
  const ready = useDevice() !== null;
  const allowed = useMotionAllowed();
  return ready && allowed;
}

export interface Scrub {
  /** 0 when the top of the section reaches the top of the screen, 1 when its bottom reaches the bottom. For tall, pinned sections. */
  pin: number;
  /** 0 when the section first shows at the bottom of the screen, 1 when it has left at the top. */
  pass: number;
}

/** Calls `paint` with the place of the section on the screen, only while it can be seen. */
export function useScrub(ref: RefObject<HTMLElement | null>, moving: boolean, paint: (s: Scrub, el: HTMLElement) => void) {
  const draw = useEffectEvent(paint);
  useEffect(() => {
    const el = ref.current;
    if (!el || !moving) return;
    let last = NaN;
    const tick = () => {
      const { top, height } = placeOf(el);
      const h = window.innerHeight;
      if (top > h * 1.2 || top + height < -h * 0.2 || top === last) return;
      last = top;
      draw({ pin: clamp01(-top / Math.max(1, height - h)), pass: clamp01((h - top) / (h + height)) }, el);
    };
    const leave = follow(el);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      leave();
    };
  }, [ref, moving]);
}

/** Scrolls a pinned section to one of its stops. */
export function goTo(el: HTMLElement | null, pin: number) {
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top + pin * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
}
