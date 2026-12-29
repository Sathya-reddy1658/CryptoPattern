"use client";

import type { ArtProps } from "./art";
import { Frame, Person, T } from "./solid";

/** Where the people at the back stand: far ones first, so near ones cover them. */
const CROWD = [0, 1, 2].flatMap((row) => Array.from({ length: 6 - row }, (_, i) => [66 + row * 14 + i * 27, 226 + row * 19] as const));

/** Buyers on the left, sellers on the right, and a gap nobody has closed yet. */
export default function Queue({ d, beat, alt }: ArtProps<"queue">) {
  const met = beat >= 1;
  const floor = 292;
  const side = (list: number[], dir: 1 | -1, ink: string) =>
    list.map((price, i) => {
      const x = 200 - dir * (78 + i * 52);
      const first = i === 0;
      const lead = first && met ? dir * 40 : met ? dir * 14 : 0;
      return (
        <g key={price}>
          <Person x={x} y={floor + i * 7} size={1.28 - i * 0.08} ink={ink} dx={lead / 1.28} delay={i * 70} />
          <g className="k-glide" style={{ transform: `translate(${lead}px, 0px)`, transitionDelay: `${i * 70}ms` }}>
            <rect x={x - 25} y={floor - 146 + i * 22} width={50} height={29} fill={first && met ? "var(--gold)" : "#f6f1e8"} className="k-paint" />
            <path d={`M${x} ${floor - 117 + i * 22}v${12}`} stroke="#f6f1e8" strokeWidth={3} />
            <text x={x} y={floor - 125 + i * 22} fontSize={18} textAnchor="middle" className="k-big" fill="#17100a">
              ₹{first && met ? d.deal : price}
            </text>
          </g>
        </g>
      );
    });
  return (
    <Frame alt={alt}>
      <path d="M0 292H400L340 336H60Z" fill="#fff" opacity={0.06} />
      <path d="M200 150V322" stroke="#fff" strokeOpacity={met ? 0 : 0.5} strokeDasharray="3 7" className="k-fade" />
      {/* The rest of the crowd. Nobody there can trade before the ones in front of them. */}
      {[1, -1].map((dir) =>
        CROWD.map(([cx, cy], i) => <Person key={`${dir}${i}`} x={200 - dir * cx} y={cy} size={0.86} ink={`color-mix(in oklab, ${dir === 1 ? "var(--up)" : "var(--down)"} ${46 - (290 - cy) * 0.5}%, #06070d)`} dx={met ? dir * (12 + (i % 4) * 5) : 0} delay={i * 24} />),
      )}
      {[...side(d.buyers, 1, "var(--up)")].reverse()}
      {[...side(d.sellers, -1, "var(--down)")].reverse()}
      <T x={66} y={356} size={20} ink="var(--up)">
        {d.words.buyers}
      </T>
      <T x={334} y={356} size={20} ink="var(--down-text)">
        {d.words.sellers}
      </T>
      <T x={200} y={138} on={!met}>
        {d.words.gap}
      </T>
      {met && <circle cx={200} cy={250} r={26} fill="none" stroke="var(--gold)" strokeWidth={5} className="k-burst" />}
      <g className="k-fade" style={{ opacity: met ? 1 : 0 }}>
        <text key={String(beat >= 2)} x={200} y={92} fontSize={92} textAnchor="middle" className="k-huge k-pop" fill="var(--gold)">
          ₹{d.deal}
        </text>
        <T x={200} y={118} size={19}>
          {beat >= 2 ? d.words.next : d.words.last}
        </T>
      </g>
    </Frame>
  );
}
