"use client";

import { useRef, useState } from "react";
import type { StoryWords } from "@/lib/ui/stories/first-buy";
import { Tape } from "./tape";
import { useSeen } from "./use-seen";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** The first moment once more. Now the chart says what it is, and you choose how much goes in. */
export function Again({ w, coin }: { w: StoryWords["again"]; coin: string }) {
  const box = useRef<HTMLElement>(null);
  const seen = useSeen(box, "0px 0px -45% 0px");
  const [amount, setAmount] = useState(2000);
  return (
    <section ref={box} className="open again" id="again" data-seen={seen}>
      <Tape alt={w.alt} coin={coin} />
      <div className="open-words shell">
        <p className="open-now">
          {w.time} <b>{w.same}</b>
        </p>
      </div>
      <div className="again-hand shell">
        <ol className="again-marks">
          {w.marks.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ol>
        <p className="again-ask">{w.ask}</p>
        <label>
          <span className="num">
            <span>{w.amount} <b>{inr(amount)}</b></span>
            <span><b>{inr(10_000 - amount)}</b> {w.safe}</span>
          </span>
          <input type="range" min={0} max={10_000} step={500} value={amount} aria-valuetext={inr(amount)} onChange={(e) => setAmount(+e.target.value)} className="slider slider-big w-full" />
        </label>
        <p className="again-left">
          {w.ifFall} <b className="num">{inr(10_000 - amount + amount * 0.1594)}</b> <span>{w.was}</span>
        </p>
      </div>
    </section>
  );
}
