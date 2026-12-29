"use client";

import type { ArtProps } from "./art";
import { Frame, INK } from "./solid";

/** Boxes with open tops. Things drop into the one they belong to. */
export default function Bins({ d, beat, alt }: ArtProps<"bins">) {
  const cols = d.bins.length > 3 ? 2 : d.bins.length;
  const rows = Math.ceil(d.bins.length / cols);
  const [w, h] = [400 / cols, 392 / rows];
  return (
    <Frame alt={alt}>
      {d.bins.map((b, k) => {
        const [x, floor] = [(k % cols) * w + 6, Math.floor(k / cols) * h + h - 50];
        const wide = w - 32;
        const tall = h - 92;
        const mine = d.items.filter((i) => i.bin === k);
        const ink = INK[b.ink];
        const size = cols > 2 ? 16 : 17;
        return (
          <g key={b.name}>
            <path d={`M${x} ${floor}V${floor - tall}l18 -10h${wide}V${floor - 10}l-18 10z`} fill={`color-mix(in oklab, ${ink} 24%, #000)`} />
            {mine.map((item, i) => {
              const on = beat >= item.beat;
              const iw = Math.min(wide - 6, item.name.length * size * 0.56 + 18);
              const ix = x + 6 + (i % 2) * Math.max(0, wide - iw - 6);
              return (
                <g key={item.name} className="k-drop" data-on={on} style={{ transitionDelay: `${(i % 4) * 130}ms`, "--tilt": `${i % 2 ? 14 : -14}deg` } as React.CSSProperties}>
                  <rect x={ix + 3} y={floor - 58 - i * 32 + 3} width={iw} height={28} fill="#000" opacity={0.4} />
                  <rect x={ix} y={floor - 58 - i * 32} width={iw} height={28} fill="#f0e6d4" />
                  <text x={ix + iw / 2} y={floor - 38 - i * 32} fontSize={size} textAnchor="middle" className="k-word" fill="#17100a">
                    {item.name}
                  </text>
                </g>
              );
            })}
            <path d={`M${x} ${floor}V${floor - 24}h${wide}v24z`} fill={ink} />
            <path d={`M${x + wide} ${floor}v-24l18 -10v24z`} fill={`color-mix(in oklab, ${ink} 48%, #000)`} />
            <text x={x + wide / 2 + 6} y={floor + 24} fontSize={cols > 2 ? 18 : 21} textAnchor="middle" className="k-big" fill={ink === "var(--room)" ? "var(--room-2)" : ink}>
              {b.name}
            </text>
            {b.say && (
              <text x={x + wide / 2 + 6} y={floor + 43} fontSize={16} textAnchor="middle" className="k-word" fill="var(--soft)">
                {b.say}
              </text>
            )}
          </g>
        );
      })}
    </Frame>
  );
}
