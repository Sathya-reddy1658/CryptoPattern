import type { ReactNode } from "react";

/** The slider of the stories: a name, the value beside it, and one long track. */
export function Pull({ name, show, say, min = 0, max = 1, step = 0.01, value, on }: { name: string; show?: string; say: string; min?: number; max?: number; step?: number; value: number; on: (v: number) => void }) {
  return (
    <label className="pull">
      <span>
        {name} {show && <b className="num">{show}</b>}
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={say} onChange={(e) => on(+e.target.value)} className="slider slider-big w-full" />
    </label>
  );
}

/** Two large numbers over a picture. */
export function Sums({ rows }: { rows: { name: string; sum: ReactNode; note?: string; ink?: "gold" | "down" | "up" }[] }) {
  return (
    <div className="sums num">
      {rows.map((r) => (
        <p key={r.name} data-ink={r.ink}>
          {r.name} <b>{r.sum}</b>
          {r.note && <small>{r.note}</small>}
        </p>
      ))}
    </div>
  );
}

/** What just happened, in one line, and why. */
export const End = ({ end, why }: { end: string; why?: string }) => (
  <figcaption>
    <strong>{end}</strong> {why}
  </figcaption>
);

export const inr = (n: number) => `₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;
export const signed = (n: number) => `${Math.round(n) < 0 ? "−" : Math.round(n) > 0 ? "+" : ""}${inr(n)}`;
