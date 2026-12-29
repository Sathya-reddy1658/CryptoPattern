"use client";

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import type { StoryWords } from "@/lib/ui/stories/first-buy";
import { START, Tape, type TapeHandle } from "./tape";
import { stillHeld, takeFocus, useHold } from "./use-hold";

const AFTER = 79.2;
const ease = (p: number) => 1 - (1 - p) ** 3;
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** The first five seconds: a moving price, ₹10,000 and one button. What you bought is not said here. */
export function Open({ w, name, example }: { w: StoryWords["open"]; name: string; example: string }) {
  const tape = useRef<TapeHandle>(null);
  const box = useRef<HTMLElement>(null);
  const cash = useRef<HTMLElement>(null);
  const part = useRef(0);
  const [stage, setStage] = useState<"wait" | "let" | "bought" | "asked">("wait");
  const over = stage === "bought" || stage === "asked";

  // The price moves on its own. Your finger pushes it the last bit, and after that it falls away.
  useEffect(() => {
    if (!motionAllowed()) {
      if (over) tape.current!.put(AFTER);
      return;
    }
    let [frame, on, last] = [0, true, 0];
    const from = performance.now();
    const loop = (t: number) => {
      if (on) frame = requestAnimationFrame(loop);
      if (t - last < 45) return;
      last = t;
      const s = (t - from) / 1000;
      const shake = Math.sin(s * 2.1) * 0.05 + Math.sin(s * 5.3) * 0.03;
      if (over) tape.current!.put(80 - 0.8 * ease(Math.min(1, s / 2.6)));
      else {
        const calm = Math.min(79.86, START + s * 0.012 + shake);
        tape.current!.put(calm + (80 - calm) * ease(part.current));
      }
    };
    const eye = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      cancelAnimationFrame(frame);
      if (on) frame = requestAnimationFrame(loop);
    });
    eye.observe(box.current!);
    const ask = over ? setTimeout(() => setStage("asked"), 2700) : undefined;
    return () => {
      cancelAnimationFrame(frame);
      eye.disconnect();
      clearTimeout(ask);
    };
  }, [over]);

  const { hold } = useHold({
    ms: 1500,
    onFrame: (p) => {
      part.current = p;
      box.current!.style.setProperty("--p", String(p));
      cash.current!.textContent = money(10_000 * (1 - p));
    },
    onLet: () => setStage("let"),
    onDone: () => {
      navigator.vibrate?.(20);
      setStage(motionAllowed() ? "bought" : "asked");
    },
  });
  return (
    <section ref={box} className="open" id="top" data-stage={stage}>
      <Tape ref={tape} alt={w.alt} coin={w.coin} bought={w.paid} />
      <div className="open-words shell" aria-live="polite">
        <p className="open-name">{name}</p>
        <p className="open-now">
          {w.time} <b>{w.you}</b>
        </p>
        <p className="open-let">{stage === "let" ? w.let : ""}</p>
        <div className="open-then">
          <p className="open-later">
            <b>{w.bought}</b> <span>{w.later}</span>
          </p>
          <p className="open-ask">{w.of}</p>
        </div>
      </div>
      <div className="open-hand shell">
        <p className="open-cash">
          {over ? w.after : w.account} <b ref={cash} className="num">₹10,000</b>
        </p>
        {over ? (
          <a href="#what" ref={takeFocus} onKeyDown={stillHeld} className="hold hold-done">
            {w.down} <span aria-hidden>↓</span>
          </a>
        ) : (
          <button {...hold} className="hold">
            <i aria-hidden />
            <span>{w.hold}</span>
          </button>
        )}
        <p className="open-tag">{example}</p>
      </div>
    </section>
  );
}
