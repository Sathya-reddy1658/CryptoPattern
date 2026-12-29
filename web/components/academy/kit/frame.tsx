import type { ReactNode } from "react";
import type { Ink } from "@/lib/ui/board-types";

export const INK: Record<Ink, string> = { up: "var(--up)", down: "var(--down)", gold: "var(--gold)", room: "var(--room-2)", plain: "#ece7dc", grey: "#8b8f9c" };
export const TEXT: Record<Ink, string> = { ...INK, down: "var(--down-text)", grey: "#b4b7c1" };
/** The ground everything stands on. Words carry a thin edge of it, so a line behind them never cuts through. */
export const GROUND = "#090b11";
export const HAIR = "rgb(255 255 255 / 0.16)";

/** Value for a beat. The last one holds. */
export const at = <T,>(list: T[], beat: number): T => list[Math.min(list.length - 1, Math.max(0, beat))];

/** Words inside a picture. Sixteen units is the smallest size: that is 14 px on a phone. */
export function T({ x, y, size = 17, ink = "#ece7dc", anchor = "middle", big = false, delay = 0, on = true, children }: { x: number; y: number; size?: number; ink?: string; anchor?: "start" | "middle" | "end"; big?: boolean; delay?: number; on?: boolean; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={size} fill={ink} textAnchor={anchor} className={big ? "k-big k-fade k-say" : "k-word k-fade k-say"} style={{ opacity: on ? 1 : 0, transitionDelay: `${delay}ms` }}>
      {children}
    </text>
  );
}

/** The frame of a picture: 400 units wide, so words keep their size on a phone. */
export function Frame({ alt, tall = 400, children }: { alt: string; tall?: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 400 ${tall}`} role="img" aria-label={alt} className="k-frame">
      {children}
    </svg>
  );
}

/** Chart paper: thin lines, strongest where a price is read. */
export function Grid({ x = 0, y, w = 400, h, rows = 6, cols = 8 }: { x?: number; y: number; w?: number; h: number; rows?: number; cols?: number }) {
  const across = Array.from({ length: rows + 1 }, (_, i) => `M${x} ${(y + (h * i) / rows).toFixed(1)}h${w}`).join("");
  const down = Array.from({ length: cols + 1 }, (_, i) => `M${(x + (w * i) / cols).toFixed(1)} ${y}v${h}`).join("");
  return <path d={across + down} stroke="#fff" strokeOpacity={0.07} strokeWidth={0.8} />;
}

const n = (v: number) => +v.toFixed(1);
/** Wick and body of a candle as one shape with short numbers. A page holds hundreds of them. Heights in picture units. */
export function candlePath(x: number, w: number, line: number, c: { high: number; low: number; open: number; close: number }) {
  const [top, bottom] = [Math.min(c.open, c.close), Math.max(c.open, c.close)];
  return `M${n(x - w / 2)} ${n(top)}h${n(w)}v${n(Math.max(1.2, bottom - top))}h${-n(w)}zM${n(x - line / 2)} ${n(c.high)}h${n(line)}V${n(c.low)}h${-n(line)}z`;
}

/** One flat candle: thin wick, sharp body. */
export function Candle({ x, w, high, low, open, close, className, on, delay = 0 }: { x: number; w: number; /** All in picture units, so high is the smaller number. */ high: number; low: number; open: number; close: number; className?: string; on?: boolean; delay?: number }) {
  return <path className={className} data-on={on} style={className && delay ? { transitionDelay: `${delay}ms` } : undefined} d={candlePath(x, w, Math.max(0.9, Math.min(1.8, w * 0.14)), { high, low, open, close })} fill={close <= open ? "var(--up)" : "var(--down)"} />;
}

/** Pushes labels apart so they never sit on each other. Takes and returns heights in the same order. */
export function spread(ys: number[], gap: number, top = -Infinity, bottom = Infinity): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  order.forEach((o, k) => (o.y = Math.max(o.y, k ? order[k - 1].y + gap : top)));
  for (let k = order.length - 1; k >= 0; k--) order[k].y = Math.min(order[k].y, k === order.length - 1 ? bottom : order[k + 1].y - gap);
  const out = [...ys];
  order.forEach((o) => (out[o.i] = o.y));
  return out;
}
