import "./rooms.css";
import type { CSSProperties, ReactNode } from "react";

export type ArtId = "signals" | "academy" | "patterns" | "paper" | "results" | "tools" | "journal" | "pro" | "howTo" | "glossary" | "guides";

const tones = {
  up: ["#19f58c", "#7dffc2", "#0a7a48"],
  down: ["#ff4a68", "#ff9bac", "#85182c"],
  fire: ["#ff6b1a", "#ffb482", "#8c2f0a"],
  gold: ["#ffc53d", "#ffe9a8", "#94630c"],
  violet: ["#8b6cff", "#c9bbff", "#3d2a94"],
  blue: ["#3f8cff", "#a3cbff", "#1a4796"],
  dim: ["#3a3f52", "#5c6379", "#20232f"],
} as const;
type Tone = keyof typeof tones;

/** One solid candle: front, top and side. `wick` is how far the thin line reaches out above and below. */
function Solid({ x, y, w = 12, h, tone, wick = 0, i = 0 }: { x: number; y: number; w?: number; h: number; tone: Tone; wick?: number; i?: number }) {
  const [front, top, side] = tones[tone];
  const d = w * 0.4;
  return (
    <g className="m-solid" style={{ "--i": i } as CSSProperties}>
      {wick > 0 && <path d={`M${x + w / 2 + d / 2} ${y - wick}V${y + h + wick}`} stroke={front} strokeWidth={2} />}
      <path d={`M${x + w} ${y}l${d} ${-d}v${h}l${-d} ${d}z`} fill={side} />
      <path d={`M${x} ${y}l${d} ${-d}h${w}l${-d} ${d}z`} fill={top} />
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill={front} />
    </g>
  );
}
const line = (y: number, color: string, dash = "5 4") => <path d={`M8 ${y}H192`} stroke={color} strokeWidth={1.5} strokeDasharray={dash} />;
const word = (x: number, y: number, size: number, fill: string, text: string) => (
  <text x={x} y={y} fontSize={size} fill={fill} className="display" textAnchor="middle">
    {text}
  </text>
);
/** Candles from [top of body, height, up?], evenly spaced. */
const row = (list: [number, number, Tone][], x0: number, step: number, w: number, wick = 6) => list.map(([y, h, tone], i) => <Solid key={i} x={x0 + i * step} y={y} w={w} h={h} tone={tone} wick={wick} i={i} />);

const pictures: Record<ArtId, ReactNode> = {
  // A trade between its stop and its target.
  signals: (
    <>
      {line(18, "#19f58c")}
      {line(66, "#ffc53d", "none")}
      {line(98, "#ff4a68")}
      {row([[70, 16, "down"], [62, 20, "up"], [48, 20, "up"], [50, 10, "down"], [32, 24, "up"], [20, 20, "up"]], 26, 26, 13)}
    </>
  ),
  // Eight levels, the last two in gold.
  academy: <>{Array.from({ length: 8 }, (_, i) => <Solid key={i} x={12 + i * 21.5} y={92 - i * 10.5} w={18} h={20 + i * 10.5} tone={i > 5 ? "gold" : "fire"} i={i} />)}</>,
  // A double bottom.
  patterns: <>{row([[18, 22, "violet"], [36, 24, "violet"], [58, 26, "violet"], [48, 20, "violet"], [34, 20, "violet"], [48, 20, "violet"], [60, 25, "violet"], [40, 26, "violet"], [18, 28, "violet"]], 12, 20, 11)}</>,
  paper: (
    <>
      {line(58, "#fff", "none")}
      {row([[60, 18, "down"], [66, 16, "down"], [56, 24, "up"], [44, 20, "up"], [48, 12, "down"], [30, 24, "up"]], 14, 24, 12)}
      <circle cx={176} cy={28} r={6} fill="#ffc53d" />
      <path d="M156 28h14" stroke="#ffc53d" strokeWidth={1.5} strokeDasharray="3 3" />
    </>
  ),
  // Wins stand on the line, losses hang below it. Both are shown.
  results: (
    <>
      <path d="M8 60H192" stroke="#8a8fa3" strokeWidth={1.5} />
      {(
        [["up", 26], ["down", 22], ["up", 42], ["down", 30], ["down", 14], ["up", 20], ["down", 24], ["up", 34]] as [Tone, number][]
      ).map(([tone, h], i) => <Solid key={i} x={14 + i * 22} y={tone === "up" ? 60 - h : 62} w={14} h={h} tone={tone} i={i} />)}
    </>
  ),
  // How far a price can fall at more leverage.
  tools: (
    <>
      <path d="M34 92A66 66 0 0 1 166 92" fill="none" stroke="#3a3f52" strokeWidth={14} />
      <path d="M34 92A66 66 0 0 1 64 37" fill="none" stroke="#19f58c" strokeWidth={14} />
      <path d="M136 37A66 66 0 0 1 166 92" fill="none" stroke="#ff4a68" strokeWidth={14} />
      <path className="m-needle" d="M96 92 100 34l4 58z" fill="#ffc53d" />
      <circle cx={100} cy={92} r={9} fill="#ffc53d" />
    </>
  ),
  journal: (
    <>
      <path d="M34 12h136v92H34z" fill="#1c2030" />
      <path d="M34 12h9v92h-9z" fill="#ffc53d" />
      {(["up", "down", "up", "down"] as Tone[]).map((tone, i) => (
        <g key={i} className="m-solid" style={{ "--i": i } as CSSProperties}>
          <path d={`M56 ${22 + i * 20}h7v14h-7z`} fill={tones[tone][0]} />
          <path d={`M74 ${29 + i * 20}h${[62, 44, 74, 52][i]}`} stroke="#8a8fa3" strokeWidth={4} />
        </g>
      ))}
    </>
  ),
  pro: (
    <g className="m-solid">
      <path d="M30 24 158 12l14 76L44 102z" fill="#2b1f0a" stroke="#ffc53d" strokeWidth={2} />
      <path d="M102 17l24-2 14 78-24 3z" fill="#ffe08a" opacity={0.22} />
      {word(76, 50, 26, "#ffe08a", "PRO")}
      <path d="M58 74v12M70 70v14M82 72v10M94 66v14" stroke="#ffc53d" strokeWidth={5} />
    </g>
  ),
  // One, two, three.
  howTo: (
    <>
      {[1, 2, 3].map((n, i) => (
        <g key={n} className="m-solid" style={{ "--i": i * 2 } as CSSProperties}>
          <Solid x={20 + i * 56} y={72 - i * 18} w={42} h={36 + i * 18} tone="blue" />
          {word(41 + i * 56, 101, 26, "#fff", String(n))}
        </g>
      ))}
    </>
  ),
  glossary: (
    <>
      {["A", "B", "C"].map((letter, i) => (
        <g key={letter} className="m-solid" style={{ "--i": i * 2 } as CSSProperties}>
          <Solid x={18 + i * 58} y={[52, 34, 48][i]} w={42} h={50} tone={(["fire", "gold", "fire"] as const)[i]} />
          {word(39 + i * 58, [89, 71, 85][i], 32, "#1d0a00", letter)}
        </g>
      ))}
    </>
  ),
  // A page with the fake ones crossed out.
  guides: (
    <>
      <path d="M52 8h82l16 16v82H52z" fill="#efe6d6" />
      <path d="M134 8v16h16z" fill="#b8ad99" />
      <path d="M66 34h52M66 48h68M66 62h60M66 76h34" stroke="#8b8272" strokeWidth={5} />
      <g className="m-solid">
        <path d="M112 68h44v30h-44z" fill="none" stroke="#d0183c" strokeWidth={4} transform="rotate(-10 134 83)" />
        <path d="m124 75 20 16M144 75l-20 16" stroke="#d0183c" strokeWidth={6} transform="rotate(-10 134 83)" />
      </g>
    </>
  ),
};

/** The small picture of a page. It moves when somebody points at its door. */
export function Art({ id }: { id: ArtId }) {
  return (
    <svg viewBox="0 0 200 112" aria-hidden className="m-art">
      {pictures[id]}
    </svg>
  );
}
