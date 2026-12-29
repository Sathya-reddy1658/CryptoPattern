"use client";

import { useEffect } from "react";
import { motionAllowed } from "@/lib/ui/motion";

/** Below this the bar always stays. */
const TOP = 160;

/** The bar leaves on the way down and is back at once on the way up. Pages can read it from <html data-bar="away">. With animation off it stays. */
export function BarMotion() {
  useEffect(() => {
    const page = document.documentElement;
    let turned = window.scrollY;
    let down = false;
    let frame = 0;
    const show = () => {
      if (page.dataset.bar) delete page.dataset.bar;
    };
    const look = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      // A bounce at the end of the page is not a change of mind.
      if (y + window.innerHeight > page.scrollHeight + 1) return;
      if (y > turned === down) turned = y;
      else if (Math.abs(y - turned) > (down ? 6 : 24)) {
        down = !down;
        turned = y;
      }
      if (!down || y < TOP) return show();
      if (page.dataset.bar || document.querySelector(".bar [aria-expanded=true], .bar :focus-visible") || !motionAllowed()) return;
      page.dataset.bar = "away";
    };
    const scroll = () => {
      frame ||= requestAnimationFrame(look);
    };
    // Somebody using the keyboard must see where they are.
    const focus = (e: FocusEvent) => (e.target as Element).closest?.(".bar") && show();
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("focusin", focus);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("focusin", focus);
      show();
    };
  }, []);
  return null;
}
