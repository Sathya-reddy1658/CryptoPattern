"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, T } from "./solid";

/** Sellers as towers of coins, cheapest first. Your order eats them from the left, and the last bite is the new price. */
export default function Book({ d, alt }: ArtProps<"book">) {
  const [want, setWant] = useState(d.grip.start);
  const width = 380 / d.rows.length;
  const before = (i: number) => d.rows.slice(0, i).reduce((a, r) => a + r.coins, 0);
  const taken = d.rows.map((r, i) => Math.min(r.coins, Math.max(0, want - before(i))));
  const paid = d.rows.reduce((a, r, i) => a + taken[i] * r.price, 0);
  const last = d.rows[Math.max(0, taken.findLastIndex((n) => n > 0))].price;
  const floor = 348;
  return (
    <>
      <Frame alt={alt} tall={400}>
        <text x={10} y={22} fontSize={18} className="k-word" fill="var(--room-2)">
          {d.words.last}
        </text>
        <text key={last} x={8} y={104} fontSize={104} className="k-huge k-pop" fill="var(--gold)">
          ₹{last}
        </text>
        <T x={392} y={48} size={26} anchor="end" big>
          ₹{paid.toLocaleString("en-IN")}
        </T>
        <T x={392} y={22} size={17} anchor="end" ink="var(--room-2)">
          {d.words.pay}
        </T>
        <T x={392} y={74} size={17} anchor="end" ink="var(--room-2)">
          {d.words.each.replace("{n}", (paid / want).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}
        </T>
        {d.rows.map((r, k) => {
          const x = 10 + k * width;
          return (
            <g key={r.price}>
              <path d={`M${x} ${floor}h${width - 26}l14 -8h-${width - 26}z`} fill="#fff" opacity={0.12} />
              {Array.from({ length: r.coins }, (_, i) => {
                const mine = i >= r.coins - taken[k];
                const cx = x + 20 + (i % 2) * 38;
                const cy = floor - 10 - Math.floor(i / 2) * 19;
                return (
                  <g key={i} className="k-coin" data-mine={mine} style={{ transitionDelay: `${(r.coins - 1 - i) * 14}ms` }}>
                    <path d={`M${cx - 17} ${cy - 6}v7a17 7 0 0 0 34 0v-7z`} fill="color-mix(in oklab, var(--down) 55%, #000)" />
                    <ellipse cx={cx} cy={cy - 6} rx={17} ry={7} fill="var(--down)" />
                    <ellipse cx={cx} cy={cy - 6} rx={11} ry={4} fill="color-mix(in oklab, var(--down) 60%, #fff)" />
                  </g>
                );
              })}
              <T x={x + 40} y={floor + 24} size={22} big ink={last === r.price ? "var(--gold)" : "#f6f1e8"}>
                ₹{r.price}
              </T>
              <T x={x + 40} y={floor + 45} size={16} ink="var(--room-2)">
                {d.words.left.replace("{n}", String(r.coins - taken[k]))}
              </T>
            </g>
          );
        })}
      </Frame>
      <GripBar grip={d.grip} value={want} onChange={setWant} />
    </>
  );
}
