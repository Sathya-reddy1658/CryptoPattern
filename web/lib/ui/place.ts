import gsap from "gsap";

/**
 * Where an element is on the screen, read once for everybody at the start of each frame.
 *
 * Many sections follow the scroll. If each one asked the browser for its place and then moved something, the browser
 * would work out the whole page again for every section. Here all questions come first and all changes after.
 */
const places = new Map<Element, DOMRect>();
let users = 0;
const read = () => {
  for (const el of places.keys()) places.set(el, el.getBoundingClientRect());
};

/** Starts following elements. Returns how to stop. */
export function follow(...els: Element[]): () => void {
  for (const el of els) places.set(el, el.getBoundingClientRect());
  if (!users++) gsap.ticker.add(read, false, true);
  return () => {
    if (!--users) {
      gsap.ticker.remove(read);
      places.clear();
    }
  };
}

/** The place at the start of this frame, or now if nobody follows the element. */
export const placeOf = (el: Element): DOMRect => places.get(el) ?? el.getBoundingClientRect();
