import "./rooms.css";
import type { CSSProperties, ReactNode } from "react";

export type ArtId = "signals" | "academy" | "patterns" | "paper" | "results" | "tools" | "journal" | "pro" | "howTo" | "glossary" | "guides";

const UP = "#19f58c";
const DOWN = "#ff4a68";
const GOLD = "#ffc53d";
const GREY = "#767c92";
const FAINT = "#2c3142";

/** Fine candles from a list of closing prices (as heights in the picture). Each one opens where the last one closed. */
function Candles({ closes, x = 12, step = 8, up = UP, down = DOWN }: { closes: number[]; x?: number; step?: number; up?: string; down?: string }) {
  return closes.slice(1).map((close, i) => {
    const open = closes[i];
    const [top, bottom] = [Math.min(open, close), Math.max(open, close)];
    const at = x + i * step;
    // Wicks of different lengths, always the same ones.
    return (
      <g key={i} className="m-in" style={{ "--i": i } as CSSProperties} fill={close <= open ? up : down} stroke={close <= open ? up : down}>
        <path d={`M${at} ${top - 2 - ((i * 7) % 5)}V${bottom + 2 + ((i * 5) % 6)}`} strokeWidth={1} />
        <path d={`M${at - 2.25} ${top}h4.5v${Math.max(1.5, bottom - top)}h-4.5z`} stroke="none" />
      </g>
    );
  });
}
const level = (y: number, color: string, dash?: string) => <path d={`M4 ${y}H196`} stroke={color} strokeWidth={1} strokeDasharray={dash} />;
/** The gold line of a picture. It draws itself again when somebody points at the door. */
const trace = (d: string) => <path className="m-trace" pathLength={1} d={d} fill="none" stroke={GOLD} strokeWidth={1.75} strokeLinejoin="round" />;
const dot = (x: number, y: number, color: string) => <circle cx={x} cy={y} r={3} fill="#0a0c13" stroke={color} strokeWidth={1.5} />;
const grid = <path d="M4 28H196M4 56H196M4 84H196" stroke={FAINT} strokeWidth={0.75} />;

const pictures: Record<ArtId, ReactNode> = {
  // A trade between its stop and its target.
  signals: (
    <>
      {level(16, UP, "3 4")}
      {level(66, GOLD)}
      {level(96, DOWN, "3 4")}
      <Candles closes={[80, 86, 78, 82, 74, 70, 76, 66, 60, 64, 54, 58, 48, 42, 47, 38, 32, 36, 26, 22, 17]} x={16} />
    </>
  ),
  // Eight levels, one climb.
  academy: (
    <>
      {grid}
      {trace("M8 100h23v-12h23v-12h23v-12h23v-12h23v-12h23v-12h23v-12h23")}
      {Array.from({ length: 8 }, (_, i) => <g key={i}>{dot(19.5 + i * 23, 100 - i * 12, i > 5 ? GOLD : "#ff8a3d")}</g>)}
    </>
  ),
  // A double bottom.
  patterns: (
    <>
      {level(38, GREY, "3 4")}
      <Candles closes={[12, 20, 28, 24, 40, 52, 64, 82, 88, 76, 66, 54, 44, 40, 50, 62, 74, 86, 80, 64, 48, 36, 24]} x={13} up="#a9adbd" down="#5f657a" />
      {trace("M13 14 69 94 109 40 143 92 187 20")}
    </>
  ),
  // The last price, and where it goes next is open.
  paper: (
    <>
      {grid}
      <Candles closes={[74, 82, 78, 88, 92, 84, 76, 80, 68, 60, 66, 56, 48, 53, 44, 36, 41, 34]} x={12} />
      <path d="M148 34H196" stroke={GOLD} strokeWidth={1} strokeDasharray="2 3" />
      <path d="M156 12V100" stroke={GREY} strokeWidth={0.75} strokeDasharray="2 3" />
      {dot(156, 34, GOLD)}
    </>
  ),
  // Wins stand on the line, losses hang below it. Both are shown.
  results: (
    <>
      {[26, -18, 34, -24, -14, 18, -22, 40, -16, 22, -26, -12, 30, -20, 16, -24, 36, -18].map((h, i) => (
        <path key={i} className="m-in" style={{ "--i": i } as CSSProperties} d={`M${15 + i * 10} ${h > 0 ? 56 - h : 57}h4v${Math.abs(h)}h-4z`} fill={h > 0 ? UP : DOWN} />
      ))}
      {level(56.5, "#a9adbd")}
    </>
  ),
  // The distance from entry to stop, measured.
  tools: (
    <>
      {level(30, GOLD)}
      {level(86, DOWN, "3 4")}
      <Candles closes={[52, 44, 48, 38, 42, 34, 38, 30, 36, 42, 38, 48]} x={12} />
      <path d={`M150 30V86M144 30h12M144 86h12${Array.from({ length: 6 }, (_, i) => `M150 ${38 + i * 8}h${i === 2 ? 8 : 5}`).join("")}`} stroke="#d9dbe4" strokeWidth={1.25} fill="none" />
    </>
  ),
  // Trades written down, line by line.
  journal: (
    <>
      <path d="M12 10V102" stroke={GOLD} strokeWidth={1.5} />
      {[UP, DOWN, UP, DOWN, UP].map((tone, i) => (
        <g key={i} className="m-in" style={{ "--i": i * 2 } as CSSProperties}>
          <path d={`M24 ${14 + i * 20}v8`} stroke={tone} strokeWidth={2} />
          <path d={`M36 ${18 + i * 20}h${[58, 40, 66, 48, 54][i]}`} stroke={GREY} strokeWidth={1.25} />
          <path d={`M130 ${22 + i * 20}l10 -4 9 3 11 ${tone === UP ? -7 : 5} 10 2 12 ${tone === UP ? -5 : 5}`} stroke={tone} strokeWidth={1} fill="none" />
          <path d={`M24 ${28 + i * 20}H188`} stroke={FAINT} strokeWidth={0.75} />
        </g>
      ))}
    </>
  ),
  // The whole board in gold.
  pro: (
    <>
      <path d="M16 6H196V94L184 106H4V18z" fill="none" stroke={GOLD} strokeWidth={1} />
      <Candles closes={[78, 84, 74, 80, 70, 74, 62, 66, 54, 60, 50, 42, 48, 38, 42, 32, 36, 26]} x={30} up="#ffd977" down="#8a631a" />
    </>
  ),
  // From the signal to the order: the entry, the way, the target.
  howTo: (
    <>
      {level(20, UP, "3 4")}
      {level(94, DOWN, "3 4")}
      {trace("M6 84 24 70 38 78 58 58 76 66 94 48 110 55 130 36 146 42 170 20")}
      {dot(58, 58, GOLD)}
      {dot(110, 55, GOLD)}
      {dot(170, 20, UP)}
    </>
  ),
  // One candle and the names of its parts.
  glossary: (
    <>
      <path d="M72 8V104" stroke={UP} strokeWidth={1.25} />
      <path d="M62 30h20v48H62z" fill="#0d2a20" stroke={UP} strokeWidth={1.25} />
      <path d="M78 8H124M88 30h36M88 78h36M78 104h46" stroke={GREY} strokeWidth={0.75} strokeDasharray="2 3" />
      <path d="M130 8h38M130 30h26M130 78h32M130 104h22" stroke="#d9dbe4" strokeWidth={1.5} />
    </>
  ),
  // A message checked line by line, and the line that gives it away.
  guides: (
    <>
      <path d="M48 6h92l12 12v88H48z" fill="none" stroke={GREY} strokeWidth={1} />
      <path d="M76 26h58M76 44h46M76 80h52" stroke={GREY} strokeWidth={1.25} />
      <path d="m59 26 3 3 6-7M59 44l3 3 6-7M59 80l3 3 6-7" stroke={UP} strokeWidth={1.25} fill="none" />
      <path className="m-in" d="M76 62h64M60 58l8 8M68 58l-8 8" stroke={DOWN} strokeWidth={1.5} />
    </>
  ),
};

/** The small picture of a page, drawn like a chart. Its gold line runs again when somebody points at the door. */
export function Art({ id }: { id: ArtId }) {
  return (
    <svg viewBox="0 0 200 112" aria-hidden className="m-art">
      {pictures[id]}
    </svg>
  );
}
