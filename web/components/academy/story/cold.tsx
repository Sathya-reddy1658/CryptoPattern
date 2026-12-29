"use client";

import type { ReactNode } from "react";
import { takeFocus } from "./use-hold";

export type ColdWords = { set: ReactNode; later: ReactNode; ask: string; go: string; tag: string };
/** The first screen of a lesson: a moment, something to do, and the question that stays open. */
export function Cold({ look, w, name, done, art, children }: { look: string; w: ColdWords; name: string; done: boolean; art: ReactNode; children: ReactNode }) {
  return (
    <section className={`open cold ${look}`} id="top" data-stage={done ? "asked" : "wait"}>
      <div className="open-words shell">
        <p className="open-name">{name}</p>
        <p className="open-now" aria-live="polite">
          <b>{w.set}</b>
        </p>
        <div className="open-then" aria-live="polite">
          <p className="open-later">{w.later}</p>
          <p className="open-ask">{w.ask}</p>
        </div>
      </div>
      <div className="shell">{art}</div>
      <div className="open-hand shell">
        {done ? (
          <a href="#what" ref={takeFocus} className="hold hold-done">
            {w.go} <span aria-hidden>↓</span>
          </a>
        ) : (
          <div className="needs-hand">{children}</div>
        )}
        <p className="open-tag">{w.tag}</p>
      </div>
    </section>
  );
}

/** Buttons that change a picture. */
export const Picks = ({ of, at, on, name }: { of: string[]; at?: number; on: (i: number) => void; name: string }) => (
  <div className="picks" role="group" aria-label={name}>
    {of.map((p, i) => (
      <button key={p} type="button" aria-pressed={at === i} onClick={() => on(i)}>
        {p}
      </button>
    ))}
  </div>
);

/** One large word that changes with the hand, and what it means. */
export const Verdict = ({ big, ink, children }: { big: ReactNode; ink?: "gold" | "down" | "up"; children?: ReactNode }) => (
  <div className="verdict" aria-live="polite">
    <b data-ink={ink}>{big}</b> {children}
  </div>
);
