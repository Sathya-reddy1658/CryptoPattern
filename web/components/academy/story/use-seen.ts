"use client";

import { useEffect, useState, type RefObject } from "react";

/** True once, when the element has come far enough into the screen. */
export function useSeen(ref: RefObject<Element | null>, margin = "0px 0px -35% 0px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      eye.disconnect();
    }, { rootMargin: margin });
    eye.observe(ref.current!);
    return () => eye.disconnect();
  }, [ref, margin]);
  return seen;
}
