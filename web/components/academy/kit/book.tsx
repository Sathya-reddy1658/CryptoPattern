"use client";

import { useState } from "react";
import type { ArtProps } from "./art";
import { GripBar } from "./grip";
import { Frame, Grid, T } from "./frame";

const [LEFT, RIGHT, HIGH, LOW, FLOOR] = [2, 398, 170, 306, 366];

/** Sellers' prices as steps, cheapest first. Your order fills them from the left, and the last step it reaches is the new price. */
export default function Book({ d, alt }: ArtProps<"book">) {
  const [want, setWant] = useState(d.grip.start);
  const before = (i: number) => d.rows.slice(0, i).reduce((a, r) => a + r.coins, 0);
  const all = before(d.rows.length);
  const taken = d.rows.map((r, i) => Math.min(r.coins, Math.max(0, want - before(i))));
  const paid = d.rows.reduce((a, r, i) => a + taken[i] * r.price, 0);
  const last = d.rows[Math.max(0, taken.findLastIndex((n) => n > 0))].price;
  const [cheap, dear] = [d.rows[0].price, d.rows.at(-1)!.price];
  const x = (coins: number) => LEFT + (coins / all) * (RIGHT - LEFT);
  const y = (price: number) => LOW - ((price - cheap) / (dear - cheap || 1)) * (LOW - HIGH);
  const steps = d.rows.map((r, i) => `${i ? "V" : `M${LEFT} `}${y(r.price)}H${x(before(i + 1))}`).join("");
  return (
    <>
      <Frame alt={alt} tall={392}>
        <defs>
          <linearGradient id="k-fill" x2={0} y2={1}>
            <stop stopColor="var(--gold)" stopOpacity={0.42} />
            <stop offset={1} stopColor="var(--gold)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <T x={0} y={18} anchor="start" ink="var(--soft)">
          {d.words.last}
        </T>
        <text key={last} x={-2} y={84} fontSize={80} className="k-huge k-pop" fill="var(--gold)">
          ₹{last}
        </text>
        <T x={400} y={18} anchor="end" ink="var(--soft)">
          {d.words.pay}
        </T>
        <T x={400} y={48} size={27} anchor="end" big>
          ₹{paid.toLocaleString("en-IN")}
        </T>
        <T x={400} y={74} anchor="end" ink="var(--soft)">
          {d.words.each.replace("{n}", (paid / want).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}
        </T>
        <Grid y={130} h={FLOOR - 130} rows={5} cols={10} />
        {d.rows.map((r, i) => taken[i] > 0 && <rect key={r.price} x={x(before(i))} y={y(r.price)} width={x(before(i) + taken[i]) - x(before(i))} height={FLOOR - y(r.price)} fill="url(#k-fill)" />)}
        <path d={steps} fill="none" stroke="var(--down-text)" strokeWidth={2} />
        <path d={`M${x(want)} 118V${FLOOR}`} stroke="var(--gold)" strokeWidth={1.4} />
        <circle cx={x(want)} cy={y(last)} r={5.5} fill="#090b11" stroke="var(--gold)" strokeWidth={2.4} />
        {d.rows.map((r, i) => {
          const mid = Math.min(RIGHT - 24, Math.max(LEFT + 24, (x(before(i)) + x(before(i + 1))) / 2));
          return (
            <g key={r.price}>
              <T x={mid} y={y(r.price) - 12} size={20} big ink={last === r.price ? "var(--gold)" : "#ece7dc"}>
                ₹{r.price}
              </T>
              <T x={mid} y={FLOOR + 21} size={16} ink="var(--soft)">
                {d.words.left.replace("{n}", String(r.coins - taken[i]))}
              </T>
            </g>
          );
        })}
      </Frame>
      <GripBar grip={d.grip} value={want} onChange={setWant} />
    </>
  );
}
