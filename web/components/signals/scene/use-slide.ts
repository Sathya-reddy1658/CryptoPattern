"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** Rows glide from their old place to the new one when the list changes. Only what is on screen, and only `transform`. */
export function useSlide(list: RefObject<HTMLElement | null>, key: string) {
  const old = useRef(new Map<string, number>());
  const before = useRef(key);
  useLayoutEffect(() => {
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
    const now = new Map(rows.map((r) => [r.dataset.row!, r.offsetTop]));
    if (before.current !== key && motionAllowed()) {
      const top = list.current!.getBoundingClientRect().top;
      for (const r of rows) {
        const at = now.get(r.dataset.row!)!;
        if (top + at > window.innerHeight * 1.3 || top + at < -300) continue;
        const from = old.current.get(r.dataset.row!);
        if (from === at) continue;
        r.animate([from === undefined ? { transform: "translateX(-2.5rem)", opacity: 0.3 } : { transform: `translateY(${from - at}px)` }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.3,.9,.25,1)" });
      }
    }
    old.current = now;
    before.current = key;
  });
}
