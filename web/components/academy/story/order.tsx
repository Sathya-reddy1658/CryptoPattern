"use client";

import { useRef, useState, type CSSProperties } from "react";
import type { StoryWords } from "@/lib/ui/stories/first-buy";
import { stillHeld, takeFocus, useHold } from "./use-hold";

/** The three sellers of the lesson, dearest first, as on every order screen. */
const SALE = [
  { price: 103, coins: 20, before: 15 },
  { price: 101, coins: 5, before: 10 },
  { price: 100, coins: 10, before: 0 },
];
const WANT = 16;
/** The price rows stand at real distances: ₹102 is empty. */
const row = (price: number) => 103 - price;

/** You hold the button, the coins go one by one, and the price has to climb to the next seller. */
export function Order({ w }: { w: StoryWords["order"] }) {
  const [got, setGot] = useState(0);
  const done = got === WANT;
  const count = useRef(0);
  const { hold, reset } = useHold({
    ms: 3400,
    onFrame: (p) => {
      const n = Math.round(p * WANT);
      if (n === count.current) return;
      if (n > count.current) navigator.vibrate?.(6);
      count.current = n;
      setGot(n);
    },
    onDone: () => {},
  });
  const taken = (s: (typeof SALE)[number]) => Math.min(s.coins, Math.max(0, got - s.before));
  const paid = SALE.reduce((a, s) => a + taken(s) * s.price, 0);
  const last = SALE.find((s) => taken(s) > 0)?.price ?? 100;
  // The price line: flat while one seller has coins, a step up at the next one.
  const x = (n: number) => 46 + (n / WANT) * 50;
  const y = (p: number) => row(p) * 25 + 12.5;
  const path = `M0 ${y(100)}H${x(Math.min(got, 10))}${got > 10 ? `V${y(101)}H${x(Math.min(got, 15))}` : ""}${got > 15 ? `V${y(103)}H${x(16)}` : ""}`;
  return (
    <figure className="order" data-done={done}>
      <div className="order-top">
        <p>
          {w.screen}
          <b key={last} className="num">₹{last}</b>
        </p>
        <p>
          {w.paid}
          <b className="num">₹{paid.toLocaleString("en-IN")}</b>
        </p>
      </div>
      <div className="order-book" role="img" aria-label={w.alt}>
        <div className="order-line" aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d={[0, 1, 2, 3].map((r) => `M0 ${r * 25 + 12.5}H100`).join("")} stroke="#fff" strokeOpacity={0.08} vectorEffect="non-scaling-stroke" />
            <path d={path} fill="none" stroke="var(--gold)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
          </svg>
          <i style={{ left: `${got ? x(got) : 46}%`, top: `${y(last)}%` }} />
        </div>
        <p className="order-sale" aria-hidden>{w.sale}</p>
        {[103, 102, 101, 100].map((p) => {
          const s = SALE.find((q) => q.price === p);
          return (
            <div key={p} className="order-row" data-last={p === last} aria-hidden style={{ gridRow: row(p) + 1 }}>
              <b className="num">₹{p}</b>
              {!s && <small>{w.nobody}</small>}
              <span>
                {Array.from({ length: s?.coins ?? 0 }, (_, i) => (
                  <i key={i} data-taken={i < taken(s!)} style={{ "--i": i } as CSSProperties} />
                ))}
              </span>
            </div>
          );
        })}
      </div>
      <div className="needs-hand order-hand">
        {done ? (
          <button type="button" ref={takeFocus} onKeyDown={stillHeld} className="hold hold-again" onClick={reset}>
            {w.again}
          </button>
        ) : (
          <button {...hold} className="hold" style={{ "--p": got / WANT } as CSSProperties}>
            <i aria-hidden />
            <span>{w.hold}</span>
          </button>
        )}
        <p className="num">
          {w.got} <b>{got}</b> / {WANT}
        </p>
      </div>
      <figcaption aria-live="polite">
        <span className="order-think">{w.think}</span>
        <span className="order-end">
          <strong>{w.end}</strong> {w.who}
        </span>
      </figcaption>
    </figure>
  );
}
