"use client";

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "@/lib/ui/motion";
import type { LeverageWords } from "@/lib/ui/stories/leverage";
import { draw, IN, lines, near, OUT, priceAt, W, xOf, yOf } from "./day-chart";
import { stillHeld, takeFocus, useHold } from "./use-hold";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const left = (till: number) => `${(xOf(till - 0.5) / near.wide) * 100}%`;
const top = (price: number) => `${((yOf(price) - near.top) / near.high) * 100}%`;
const [up, down] = [draw(true, IN), draw(false, IN)];
/** From 9:00 am to 2:40 pm. */
const clock = (p: number) => {
  const m = 540 + Math.round((p * 340) / 10) * 10;
  return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "am" : "pm"}`;
};

/** The opening of the leverage lesson: you buy twenty times what you have, and the day does the rest. */
export function Day({ w, name, example }: { w: LeverageWords["day"]; name: string; example: string }) {
  const [stage, setStage] = useState<"wait" | "let" | "run" | "bought" | "asked">("wait");
  const box = useRef<HTMLElement>(null);
  const rise = useRef<SVGPathElement>(null);
  const dip = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const sum = useRef<HTMLElement>(null);
  const over = stage === "bought" || stage === "asked";

  useEffect(() => {
    if (stage !== "run" && stage !== "bought") return;
    if (stage === "bought") {
      const t = setTimeout(() => setStage("asked"), motionAllowed() ? 2300 : 0);
      return () => clearTimeout(t);
    }
    const show = (p: number) => {
      const till = IN + p * (OUT - IN);
      const price = priceAt(till);
      rise.current!.setAttribute("d", draw(true, till));
      dip.current!.setAttribute("d", draw(false, till));
      dot.current!.style.cssText = `left:${left(till)};top:${top(price)}`;
      dot.current!.textContent = `₹${+price.toFixed(1)}`;
      time.current!.textContent = clock(p);
      sum.current!.textContent = inr(Math.max(0, 5000 + (price - 100) * 1000));
      box.current!.style.setProperty("--pain", String(Math.min(1, Math.max(0, (100 - price) / 5))));
    };
    if (!motionAllowed()) {
      show(1);
      const t = setTimeout(() => setStage("bought"), 0);
      return () => clearTimeout(t);
    }
    let frame = 0;
    let p = 0;
    let last = 0;
    const loop = (t: number) => {
      p = Math.min(1, p + Math.min(60, t - (last || t)) / 7000);
      last = t;
      show(p);
      if (p < 1) frame = requestAnimationFrame(loop);
      else {
        navigator.vibrate?.(60);
        setStage("bought");
      }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  const label = useRef<HTMLSpanElement>(null);
  const { hold } = useHold({
    ms: 1300,
    onFrame: (p) => {
      box.current!.style.setProperty("--p", String(p));
      sum.current!.textContent = inr(5000 + 95_000 * p * p);
      label.current!.textContent = p ? w.trade : w.yours;
    },
    onLet: () => setStage("let"),
    onDone: () => setStage("run"),
  });
  const held = stage === "wait" || stage === "let";
  return (
    <section ref={box} className="open day" id="top" data-stage={stage}>
      <div className="day-chart" role="img" aria-label={w.alt}>
        <svg viewBox={`0 ${near.top} ${near.wide} ${near.high}`} preserveAspectRatio="none" aria-hidden>
          <path d={lines} stroke="#fff" strokeOpacity={0.07} vectorEffect="non-scaling-stroke" />
          <path d={`M0 ${yOf(100)}H${W}`} stroke="var(--gold)" strokeOpacity={held ? 0.25 : 0.9} vectorEffect="non-scaling-stroke" />
          <path d={`M0 ${yOf(95)}H${W}`} stroke="var(--down)" strokeWidth={2} className="day-wall" vectorEffect="non-scaling-stroke" />
          <path ref={rise} d={up} fill="var(--up)" />
          <path ref={dip} d={down} fill="var(--down)" />
        </svg>
        <span ref={dot} className="num day-dot" aria-hidden style={{ left: left(IN), top: top(100) }}>
          ₹100
        </span>
        {!held && (
          <span aria-hidden className="day-in num" style={{ top: top(100) }}>
            {w.in}
          </span>
        )}
        {over && (
          <span aria-hidden className="day-out num" style={{ top: top(95) }}>
            {w.closed}
          </span>
        )}
      </div>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <div aria-live="polite">
          <p className="open-now">
            {stage === "run" ? (
              <b>{w.watch}</b>
            ) : (
              <>
                {w.set} <b>{w.offer}</b>
              </>
            )}
          </p>
          <p className="open-let">{stage === "let" ? w.let : ""}</p>
        </div>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.end}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="open-hand shell">
        <p className="open-cash">
          <span ref={label} key={held ? "own" : "now"}>
            {held ? w.yours : w.now}
          </span>{" "}
          <b ref={sum} className="num">₹5,000</b>
        </p>
        {over ? (
          <a href="#what" ref={takeFocus} onKeyDown={stillHeld} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : held ? (
          <button {...hold} className="hold">
            <i aria-hidden />
            <span>{w.hold}</span>
          </button>
        ) : null}
        <span ref={time} className="num day-clock" hidden={stage !== "run"} aria-hidden>
          9:00 am
        </span>
        <p className="open-tag">{example}</p>
      </div>
    </section>
  );
}
