"use client";

import { useEffect, useRef } from "react";
import { brand } from "@/config/brand";
import { LogoMark } from "@/components/shell/logo";

let played = false;

/** Scene 1. Plays in CSS alone, so it ends on time even if scripts are slow. Any tap, key or scroll skips it. */
export function Loader({ status, skip }: { status: string; skip: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const end = () => {
      root.current?.style.setProperty("display", "none");
      document.documentElement.style.setProperty("--lead", "0s");
    };
    if (played) end();
    const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, end, { once: true, passive: true }));
    const timer = setTimeout(() => {
      played = true;
      // It has faded out by now. Left in place it would keep the graphics chip busy.
      root.current?.style.setProperty("display", "none");
    }, 1100);
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, end));
    };
  }, []);
  return (
    <div ref={root} className="loader">
      <LogoMark className="loader-candle" />
      <p className="loader-word">
        <span className="block text-2xl font-black">{brand.name}</span>
        <span className="num text-sm text-muted">{status}</span>
      </p>
      <button type="button" className="loader-skip">
        {skip}
      </button>
    </div>
  );
}
