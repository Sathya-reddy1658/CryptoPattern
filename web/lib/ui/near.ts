import { useEffect, useState, type RefObject } from "react";

/** True once the element is within a screen and a half of being seen, and from then on. */
export function useNear(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "150% 0px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, near]);
  return near;
}
