"use client";

import Link from "next/link";
import { useState } from "react";
import { NumberField } from "@/components/tools/field";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { readNumber, wipeOutPrice } from "@/lib/ui/money";
import { breakout, setup, winning } from "@/lib/ui/trade";

const bars = [...setup.slice(-9), breakout, ...winning.slice(0, 5)];
const LAST = bars[bars.length - 1].close;
/** The picture shows prices from a little above the entry down to 52% below it. */
const HEIGHT = 340;
const yAt = (share: number) => 118 + share * 400;

/** Turn the leverage up and the forced exit climbs towards the price. Beside it, a calculator that works. */
export function Dial({ copy, words: w, example, locale }: { copy: HomeCopy["scene10Tools"]; words: HomeWords["dial"]; example: string; locale: Locale }) {
  const [x, setX] = useState(5);
  const [loss, setLoss] = useState("500");
  const [stop, setStop] = useState(2);
  const [fees, setFees] = useState("0.2");
  const wall = wipeOutPrice(60_000, x, "long");
  const fall = wall === null ? null : 1 - wall / 60_000;
  const at = fall === null ? HEIGHT + 40 : yAt(fall);
  const risk = readNumber(loss);
  const cost = readNumber(fees) / 100;
  const size = risk > 0 && cost >= 0 ? risk / (stop / 100 + cost) : null;
  const low = Math.min(...bars.map((b) => b.low));
  const high = Math.max(...bars.map((b) => b.high));
  const y = (v: number) => 118 + ((LAST - v) / (high - low)) * 90;
  return (
    <section aria-labelledby="dial-title" className="relative z-10 py-20 md:py-28">
      <div className="shell">
        <h2 id="dial-title" className="max-w-[20ch]">
          {copy.title}
        </h2>
        <p className="lead mt-4 max-w-[58ch]">{copy.sub}</p>
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.75fr_1fr]">
          <div className="relative overflow-hidden bg-[var(--night-2)]" style={{ boxShadow: `inset 0 0 ${x * 2}px rgb(255 74 104 / ${Math.min(0.6, x / 70)})` }}>
            <span className="tag tag-example absolute right-4 top-4 z-10">{example}</span>
            <svg viewBox={`0 0 640 ${HEIGHT}`} role="img" aria-label={fall === null ? w.one : fill(w.gone, { move: percent(fall, 1) })} className="block h-72 w-full md:h-[23rem]" preserveAspectRatio="none">
              {bars.map((b, i) => (
                <g key={i} fill={b.close >= b.open ? "var(--up)" : "var(--down)"}>
                  <rect x={26 + i * 30 + 8} y={y(b.high)} width={2} height={y(b.low) - y(b.high)} />
                  <rect x={26 + i * 30} y={y(Math.max(b.open, b.close))} width={18} height={Math.max(3, Math.abs(y(b.open) - y(b.close)))} />
                </g>
              ))}
              <rect x={0} y={118} width={640} height={2.5} fill="var(--gold)" />
              <rect x={0} y={at} width={640} height={HEIGHT} fill="var(--down)" opacity={0.24} style={{ transition: "y 0.25s" }} />
              <rect x={0} y={at} width={640} height={4} fill="var(--down)" style={{ transition: "y 0.25s" }} />
            </svg>
            <p className="num absolute right-4 font-bold text-gold" style={{ top: `${(118 / HEIGHT) * 100}%`, transform: "translateY(-115%)" }}>
              {copy.entryLabel} 60,000
            </p>
            {fall !== null && (
              <p className="num absolute left-4 font-bold transition-[top] duration-200" style={{ top: `${Math.min(88, (at / HEIGHT) * 100 + 2)}%` }}>
                {copy.liquidationLabel} {Math.round(wall ?? 0).toLocaleString("en-US")}
              </p>
            )}
          </div>
          <div className="flex flex-col justify-center bg-[linear-gradient(160deg,rgb(255_74_104/0.2),var(--night-2)_70%)] p-6 md:p-8">
            <label className="block text-xl font-semibold">
              {copy.slider}
              <span className="display num block text-[clamp(5rem,9vw,8.5rem)] leading-[0.9]" style={{ color: `color-mix(in oklab, var(--gold), var(--down-text) ${Math.min(100, x * 2.4)}%)` }}>
                {x}x
              </span>
              <input type="range" min={1} max={50} value={x} onChange={(e) => setX(+e.target.value)} className="slider mt-3 w-full" />
            </label>
            <p className="mt-2 min-h-14 text-lg font-semibold" aria-live="polite">
              {fall === null ? w.one : fill(w.gone, { move: percent(fall, 1) })}
            </p>
          </div>
        </div>
        <div className="mt-5 grid items-center gap-x-10 gap-y-6 border-t-2 border-gold bg-[var(--night-2)] p-6 md:p-8 lg:grid-cols-[1fr_2fr_1.2fr]">
          <h3 className="text-3xl">{copy.calculator.title}</h3>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
            <NumberField label={copy.calculator.risk} prefix="₹" value={loss} onChange={setLoss} invalid={w.bad} />
            <label className="font-semibold">
              <span className="num flex justify-between">
                {copy.calculator.stop} <span>{stop}%</span>
              </span>
              <input type="range" min={0.5} max={10} step={0.5} value={stop} onChange={(e) => setStop(+e.target.value)} className="slider mt-2 w-full" />
            </label>
            <NumberField label={copy.calculator.fees} suffix="%" value={fees} onChange={setFees} invalid={w.bad} />
          </div>
          <p aria-live="polite">
            <span className="text-muted">{copy.calculator.result}</span>
            <span className="display num block text-5xl text-gold">{size === null ? "–" : rupees(Math.round(size / 100) * 100)}</span>
          </p>
          <p className="text-muted lg:col-span-3">{fill(copy.calculator.note, { risk: size === null ? "₹0" : rupees(risk) })}</p>
        </div>
        <Link href={href(locale, copy.button.href)} className="link mt-6 inline-flex min-h-11 items-center">
          {copy.button.label}
        </Link>
      </div>
    </section>
  );
}
