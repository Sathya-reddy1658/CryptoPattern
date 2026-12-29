import type { CSSProperties, ReactNode } from "react";
import type { Ink } from "@/lib/ui/board-types";

export const INK: Record<Ink, string> = { up: "var(--up)", down: "var(--down)", gold: "var(--gold)", room: "var(--room)", plain: "#f6f1e8", grey: "#7d808c" };
export const TEXT: Record<Ink, string> = { ...INK, down: "var(--down-text)", room: "var(--room-2)", grey: "#b9bbc4" };

/** Value for a beat. The last one holds. */
export const at = <T,>(list: T[], beat: number): T => list[Math.min(list.length - 1, Math.max(0, beat))];

interface BoxProps {
  x: number;
  /** The floor it stands on. */
  y: number;
  w: number;
  h: number;
  /** Depth to the back right. */
  d?: number;
  ink: string;
  delay?: number;
  opacity?: number;
  /** Moves the whole block; it glides there. */
  dx?: number;
  dy?: number;
  children?: ReactNode;
}
const SLOPE = 0.55;
/** A solid block: front, side and top, like the stairs on the homepage. Its height glides when it changes. */
export function Box({ x, y, w, h, d = w * 0.45, ink, delay = 0, opacity = 1, dx = 0, dy = 0, children }: BoxProps) {
  const tall = Math.max(0.5, h);
  const up = d * SLOPE;
  const style = (transform: string): CSSProperties => ({ transform, transitionDelay: `${delay}ms` });
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="k-glide" style={{ ...style(`translate(${dx}px, ${dy}px)`), opacity }}>
        <rect className="k-glide" x={0} y={-1} width={d} height={1} fill={`color-mix(in oklab, ${ink} 48%, #000)`} style={style(`translate(${w}px, 0px) skewY(${-(Math.atan(SLOPE) * 180) / Math.PI}deg) scale(1, ${tall})`)} />
        <rect className="k-glide" x={0} y={-1} width={w} height={1} fill={ink} style={style(`scale(1, ${tall})`)} />
        <path className="k-glide" d={`M0 0L${d} ${-up}H${w + d}L${w} 0Z`} fill={`color-mix(in oklab, ${ink} 62%, #fff)`} style={style(`translate(0px, ${-tall}px)`)} />
        {children && (
          <g className="k-glide" style={style(`translate(0px, ${-tall}px)`)}>
            {children}
          </g>
        )}
      </g>
    </g>
  );
}

/** Words inside a picture. Sixteen units is the smallest size: that is 14 px on a phone. */
export function T({ x, y, size = 17, ink = "#f6f1e8", anchor = "middle", big = false, delay = 0, on = true, children }: { x: number; y: number; size?: number; ink?: string; anchor?: "start" | "middle" | "end"; big?: boolean; delay?: number; on?: boolean; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={size} fill={ink} textAnchor={anchor} className={big ? "k-big k-fade" : "k-word k-fade"} style={{ opacity: on ? 1 : 0, transitionDelay: `${delay}ms` }}>
      {children}
    </text>
  );
}

/** A person: big head, solid coat. Crowds are made of these. */
export function Person({ x, y, ink, size = 1, dx = 0, dy = 0, delay = 0, opacity = 1 }: { x: number; y: number; ink: string; size?: number; dx?: number; dy?: number; delay?: number; opacity?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g className="k-glide" style={{ transform: `translate(${dx}px, ${dy}px)`, opacity, transitionDelay: `${delay}ms` }}>
        <ellipse cx={2} cy={0} rx={19} ry={5} fill="#000" opacity={0.35} />
        <path d="M-15 0V-32Q-15 -48 0 -48T15 -32V0Z" fill={ink} />
        <path d="M5 -47Q15 -45 15 -32V0H7V-30Q7 -42 5 -47Z" fill={`color-mix(in oklab, ${ink} 55%, #000)`} />
        <circle cx={0} cy={-60} r={13} fill={`color-mix(in oklab, ${ink} 62%, #fff)`} />
        <path d="M5 -72A13 13 0 0 1 5 -48A18 18 0 0 0 5 -72Z" fill={ink} />
      </g>
    </g>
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
