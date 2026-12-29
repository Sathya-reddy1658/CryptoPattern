"use client";

import type { ArtProps } from "./art";
import { Frame, HAIR, T, TEXT } from "./frame";

const ROW = 37;
/** Waiting orders, thinner further from the price. Only the shape, so they carry no number. */
const LENGTH = [96, 158, 214, 236, 250];

/** The two sides of a market as price levels. Between the best buyer and the best seller is a gap, until two agree. */
export default function Queue({ d, beat, alt }: ArtProps<"queue">) {
  const met = beat >= 1;
  const [sell, buy] = [d.sellers.slice(0, 4), d.buyers.slice(0, 4)];
  const upper = 30 + sell.length * ROW;
  const lower = upper + 96;
  const row = (price: number, i: number, side: "up" | "down") => {
    const best = i === 0;
    const y = side === "down" ? upper - (i + 1) * ROW : lower + i * ROW;
    const pull = met && best ? (side === "down" ? 16 : -16) : 0;
    return (
      <g key={price} className="k-glide" style={{ transform: `translate(0px, ${pull}px)`, opacity: met && !best ? 0.5 : 1 }}>
        <rect x={400 - LENGTH[i]} y={y + 4} width={LENGTH[i]} height={ROW - 8} fill={TEXT[side]} opacity={0.16} />
        <path d={`M${400 - LENGTH[i]} ${y + 4}v${ROW - 8}`} stroke={TEXT[side]} strokeWidth={1.6} />
        <path d={`M0 ${y + ROW}H400`} stroke="#fff" strokeOpacity={0.07} />
        <T x={2} y={y + 26} anchor="start" size={22} big ink={met && best ? "var(--gold)" : TEXT[side]}>
          ₹{met && best ? d.deal : price}
        </T>
      </g>
    );
  };
  return (
    <Frame alt={alt} tall={lower + buy.length * ROW + 30}>
      <T x={2} y={18} anchor="start" ink="var(--soft)">
        {d.words.sellers}
      </T>
      {sell.map((p, i) => row(p, i, "down"))}
      {buy.map((p, i) => row(p, i, "up"))}
      <T x={2} y={lower + buy.length * ROW + 24} anchor="start" ink="var(--soft)">
        {d.words.buyers}
      </T>
      <g className="k-fade" style={{ opacity: met ? 0 : 1 }}>
        <path d={`M112 ${upper + 6}V${lower - 6}M106 ${upper + 6}h12M106 ${lower - 6}h12`} stroke="#ece7dc" strokeWidth={1.2} />
        <T x={130} y={upper + 54} anchor="start" size={19}>
          {d.words.gap}
        </T>
      </g>
      <g className="k-fade" style={{ opacity: met ? 1 : 0 }}>
        <rect x={88} y={upper + 2} width={224} height={92} fill="#090b11" stroke={HAIR} />
        <text key={String(beat >= 2)} x={200} y={upper + 58} fontSize={60} textAnchor="middle" className="k-huge k-pop" fill="var(--gold)">
          ₹{d.deal}
        </text>
        <T x={200} y={upper + 82} size={16} ink="var(--soft)">
          {beat >= 2 ? d.words.next : d.words.last}
        </T>
      </g>
    </Frame>
  );
}
