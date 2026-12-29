"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Art as ArtData, Flood } from "@/lib/ui/board-types";
import { useMotionAllowed } from "@/lib/ui/motion";
import { Art } from "./art";

/**
 * Which beat of a picture is on. With more than one beat the panel holds still while the scroll turns the beats.
 * The server sends the last beat, so the picture is complete before anything moves, and without JavaScript.
 */
function useBeat(count: number) {
  const root = useRef<HTMLDivElement>(null);
  const moving = useMotionAllowed();
  const [beat, setBeat] = useState(count - 1);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || !moving) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const h = window.innerHeight;
      setLive(true);
      if (top > h * 0.62) return setBeat(-1);
      const room = height - h;
      const pin = room > 40 ? Math.min(1, Math.max(0, -top / room)) : 1;
      setBeat(count === 1 ? 0 : Math.min(count - 1, Math.floor(pin * count * 0.999)));
    };
    const soon = () => void (frame ||= requestAnimationFrame(look));
    const near = new IntersectionObserver(([e]) => {
      window.removeEventListener("scroll", soon);
      if (e.isIntersecting) window.addEventListener("scroll", soon, { passive: true });
      soon();
    });
    near.observe(el);
    return () => {
      near.disconnect();
      window.removeEventListener("scroll", soon);
      cancelAnimationFrame(frame);
    };
  }, [count, moving]);
  const go = (i: number) => {
    const el = root.current;
    if (!el) return;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + ((i + 0.5) / count) * room, behavior: "smooth" });
  };
  // Without motion there is no pin: every caption stands there, and the picture shows its last beat.
  return { root, beat: moving ? beat : count - 1, pinned: live && moving && count > 1, go };
}

interface Props {
  art: ArtData;
  /** Short name of the picture. The full description stands in the caption. */
  name: string;
  alt: string;
  beats: string[];
  flood: Flood;
  side: "left" | "right";
  eyebrow: string;
  title: ReactNode;
  term?: [string, string];
  hand?: string;
  tag?: string;
  kind?: "try" | "mistake";
  /** The same part in full words. */
  children?: ReactNode;
}

/** One idea on one screen: a large title, one sentence, and a picture that does the explaining. */
export function PanelView({ art, name, alt, beats, flood, side, eyebrow, title, term, hand, tag, kind, children }: Props) {
  const { root, beat, pinned, go } = useBeat(beats.length);
  const on = Math.max(0, beat);
  return (
    <section className="panel" data-flood={flood} data-kind={kind}>
      <div ref={root} className="panel-run" data-beats={beats.length} style={{ "--beats": beats.length } as CSSProperties}>
        <div className="panel-pin shell" data-side={side}>
          <div className="panel-words">
            <p className="panel-step">{eyebrow}</p>
            {title}
            <ol className="panel-beats" data-pinned={pinned}>
              {beats.map((b, i) => (
                <li key={b} data-on={i === on} aria-hidden={pinned && i !== on ? true : undefined}>
                  {b}
                </li>
              ))}
            </ol>
            {term && (
              <p className="panel-term">
                <b>{term[0]}:</b> {term[1]}
              </p>
            )}
            {beats.length > 1 && (
              <div className="panel-dots" data-pinned={pinned}>
                {beats.map((b, i) => (
                  <button key={b} type="button" aria-label={`${i + 1} / ${beats.length}`} aria-current={i === on} onClick={() => go(i)} />
                ))}
              </div>
            )}
          </div>
          <figure className="panel-art">
            <Art d={art} beat={beat} alt={name} />
            <figcaption>
              {tag && <span className="tag tag-example">{tag}</span>}
              {hand && <span className="panel-hand">{hand}</span>}
              <span className="sr-only">{alt}</span>
            </figcaption>
          </figure>
        </div>
      </div>
      {children}
    </section>
  );
}

/** The first screen of a lesson: the picture stands there complete, then tells its story once, step by step. */
export function HookArt({ art, name, alt, hand, tag }: { art: ArtData; name: string; alt: string; hand?: string; tag?: string }) {
  const moving = useMotionAllowed();
  const [beat, setBeat] = useState(9);
  useEffect(() => {
    if (!moving) return;
    const steps = [0, 1, 2, 9].map((n, i) => setTimeout(() => setBeat(n), 1500 + i * 1100));
    return () => steps.forEach(clearTimeout);
  }, [moving]);
  return (
    <figure className="panel-art">
      <Art d={art} beat={beat} alt={name} />
      <figcaption>
        {tag && <span className="tag tag-example">{tag}</span>}
        {hand && <span className="panel-hand">{hand}</span>}
        <span className="sr-only">{alt}</span>
      </figcaption>
    </figure>
  );
}
