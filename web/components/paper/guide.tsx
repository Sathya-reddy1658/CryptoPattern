"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { put, type PaperWords } from "./words";

/*
 * The first trade, on the real screen. One field at a time is lit, and its explanation stands right below it. Nothing is
 * simulated: the fields, the order and the trade are the normal ones, so the guide can be left at any moment.
 */
export const STEPS = ["side", "type", "amount", "stop", "target", "place", "trade"] as const;
export type Step = (typeof STEPS)[number];

export interface Guide {
  step: Step | null;
  go: (step: Step | null) => void;
  /** The order of the guide waits for its price, so there is no position yet. */
  waiting?: boolean;
}
const Now = createContext<Guide>({ step: null, go: () => {} });
export const GuideProvider = Now.Provider;

/** One field of the screen that the guide can light. */
export function Lit({ step, children, className = "", words: w }: { step: Step; children: ReactNode; className?: string; words: PaperWords }) {
  const guide = useContext(Now);
  return (
    <div data-step={step} data-lit={guide.step === step || undefined} className={`paper-step ${className}`}>
      {/* The button to place the order stays the last thing, for the eye and for the Tab key. */}
      {guide.step === step && step === "place" && <Card guide={guide} step={step} words={w} />}
      {children}
      {guide.step === step && step !== "place" && <Card guide={guide} step={step} words={w} />}
    </div>
  );
}

function Card({ guide, step, words: w }: { guide: Guide; step: Step; words: PaperWords }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    el.focus({ preventScroll: true });
    // Only the panel scrolls. The page stays where it is, so the chart never runs away.
    const field = el.closest<HTMLElement>("[data-step]")!;
    const panel = field.closest<HTMLElement>(".paper-scroll");
    if (!panel || step === "place") return;
    const [at, seen] = [field.getBoundingClientRect(), panel.getBoundingClientRect()];
    const covered = panel.querySelector<HTMLElement>(".paper-place")?.offsetHeight ?? 0;
    const over = at.bottom + 8 - (seen.bottom - covered);
    const by = at.top < seen.top ? at.top - seen.top - 8 : over > 0 ? Math.min(over, at.top - seen.top - 8) : 0;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (by) panel.scrollBy({ top: by, behavior: calm ? "auto" : "smooth" });
  }, [step]);
  const [title, text] = w.guide.steps[step === "trade" && guide.waiting ? "waiting" : step];
  const n = STEPS.indexOf(step);
  // These two go on by themselves when the thing is done.
  const byDoing = step === "side" || step === "place";
  return (
    <div ref={box} tabIndex={-1} role="group" aria-label={put(w.guide.count, { n: n + 1, of: STEPS.length })} className="paper-guide">
      <p className="num text-muted">{put(w.guide.count, { n: n + 1, of: STEPS.length })}</p>
      <p>
        <b>{title}</b> {text}
      </p>
      <div>
        {!byDoing && (
          <button type="button" className="paper-accent" onClick={() => guide.go(STEPS[n + 1] ?? null)}>
            {step === "trade" ? w.nice : w.guide.next}
          </button>
        )}
        {step !== "trade" && (
          <button type="button" className="paper-tool" onClick={() => guide.go(null)}>
            {w.guide.stop}
          </button>
        )}
      </div>
    </div>
  );
}
