"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./parts";
import { put, type PaperWords } from "./words";

/** In the order of the page. Each one points at a real control that carries the same name in `data-guide`. */
export const GUIDE = ["side", "stop", "risk", "sum", "trade"] as const;
export type GuideStep = (typeof GUIDE)[number];

const find = (step: GuideStep) => [...document.querySelectorAll<HTMLElement>(`[data-guide="${step}"]`)].find((el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0);

/**
 * Walks through one practice trade on the real page. It only points: every step is done with the normal controls, and
 * nothing is blocked meanwhile.
 */
export function Guide({ step, onNext, onStop, words: w }: { step: GuideStep; onNext: () => void; onStop: () => void; words: PaperWords }) {
  const ring = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [there, setThere] = useState(false);
  const at = GUIDE.indexOf(step);
  const [title, text] = w.guide.steps[step];

  useEffect(() => {
    let last = "";
    let seen = false;
    const look = () => {
      const target = find(step);
      setThere(target !== undefined);
      if (!target || !ring.current || !box.current) return;
      if (!seen) {
        seen = true;
        target.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
      let r = target.getBoundingClientRect();
      if (step === "side" && target.closest(".paper-thumb")) r = target.closest(".paper-thumb")!.getBoundingClientRect();
      const [bw, bh] = [box.current.offsetWidth, box.current.offsetHeight];
      const now = [r.left, r.top, r.width, r.height, bw, bh, innerWidth, innerHeight].join();
      if (now === last) return;
      last = now;
      Object.assign(ring.current.style, { left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
      // Beside it if there is room, otherwise above it, otherwise below.
      const beside = r.left > bw + 24;
      // Never on top of the shape it talks about.
      const shape = beside ? document.querySelector(".paper-pull")?.getBoundingClientRect() : undefined;
      const left = beside ? Math.max(12, Math.min(r.left, shape?.left || r.left) - bw - 16) : Math.min(innerWidth - bw - 12, Math.max(12, r.left + r.width / 2 - bw / 2));
      const above = r.top - bh - 14;
      // On a phone the stop step talks about the red line, so the box leaves the lower half of the chart free.
      const high = !beside && step === "stop";
      const top = beside ? Math.min(innerHeight - bh - 12, Math.max(76, r.top)) : high ? 72 : above > 72 ? above : Math.min(innerHeight - bh - 12, r.bottom + 14);
      Object.assign(box.current.style, { left: `${left}px`, top: `${top}px` });
    };
    look();
    const timer = setInterval(look, 150);
    return () => clearInterval(timer);
  }, [step]);

  return (
    <div className="paper-guide" data-there={there || undefined}>
      <div ref={ring} aria-hidden className="paper-guide-ring" />
      <div ref={box} role="region" aria-label={w.guide.label} className="paper-guide-box">
        <div className="flex items-center justify-between gap-3">
          <span className="num text-sm text-muted">{put(w.guide.of, { n: at + 1, all: GUIDE.length })}</span>
          <button type="button" aria-label={w.guide.skip} className="paper-tool -my-2 -mr-3" onClick={onStop}>
            <Icon name="close" className="size-4" />
          </button>
        </div>
        <div aria-live="polite">
          <b className="text-lg">{title}</b>
          <p className="mt-1">{text}</p>
        </div>
        {step !== "side" && step !== "sum" && (
          <button type="button" className="paper-accent mt-3" onClick={onNext}>
            {step === "trade" ? w.guide.done : w.guide.next}
          </button>
        )}
      </div>
    </div>
  );
}

/** Said once, to people who have not traded here yet. */
export function GuideOffer({ onStart, onSkip, words: w }: { onStart: () => void; onSkip: () => void; words: PaperWords }) {
  return (
    <aside className="paper-offer">
      <p>
        <b>{w.guide.offer}</b> {w.guide.offerText}
      </p>
      <div className="flex gap-2">
        <button type="button" className="paper-accent" onClick={onStart}>
          {w.guide.offerYes}
        </button>
        <button type="button" className="paper-quiet" onClick={onSkip}>
          {w.guide.skip}
        </button>
      </div>
    </aside>
  );
}
