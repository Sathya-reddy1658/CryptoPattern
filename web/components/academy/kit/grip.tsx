import type { Grip } from "@/lib/ui/board-types";

export const spell = (show: string, n: number) => (n < 0 && show.startsWith("₹") ? "−" : "") + show.replace("{n}", (show.startsWith("₹") ? Math.abs(n) : n).toLocaleString("en-IN", { maximumFractionDigits: 2 }));

/** The slider of a picture, with its own value written large. */
export function GripBar({ grip, value, onChange, scale }: { grip: Grip; value: number; onChange: (v: number) => void; /** For values that are not even steps. */ scale?: { from: (v: number) => number; to: (p: number) => number } }) {
  return (
    <label className="k-grip">
      <span>
        {grip.label} <b className="num">{spell(grip.show, value)}</b>
      </span>
      {scale ? (
        <input type="range" min={0} max={1000} value={Math.round(scale.from(value) * 1000)} aria-valuetext={spell(grip.show, value)} onChange={(e) => onChange(scale.to(+e.target.value / 1000))} className="slider slider-big w-full" />
      ) : (
        <input type="range" min={grip.min} max={grip.max} step={grip.step ?? 1} value={value} aria-valuetext={spell(grip.show, value)} onChange={(e) => onChange(+e.target.value)} className="slider slider-big w-full" />
      )}
    </label>
  );
}
