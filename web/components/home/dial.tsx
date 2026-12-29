"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { NumberField } from "@/components/tools/field";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { readNumber, wipeOutPrice } from "@/lib/ui/money";
import { breakout, setup, winning } from "@/lib/ui/trade";
import { BigTitle } from "./lower/big-title";
import "@/styles/big.css";
import "./dial.css";

const bars = [...setup.slice(-9), breakout, ...winning.slice(0, 5)];
const LAST = bars[bars.length - 1].close;
/** The picture shows prices from a little above the entry down to 52% below it. */
const HEIGHT = 340;
const yAt = (share: number) => 118 + share * 400;

const CRACKS = "M0 0 90 70 150 60 260 170M90 70 70 170 120 260M150 60 210 0M260 170 330 160 420 250M260 170 230 280M1000 0 920 60 900 150 780 210M900 150 960 240M780 210 700 190M780 210 800 320M1000 600 930 520 850 540 760 430M930 520 940 410M850 540 830 600M0 600 80 510 190 500 270 410M80 510 60 420M190 500 230 590";

/** The whole section is a tank. Turn the leverage up and the red tide climbs to the price. Below it, a calculator that works. */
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
    <section data-room="tools" aria-labelledby="dial-title" className="relative z-10 overflow-clip bg-[#0a0508] pb-20 md:pb-28">
      <div className="tank" style={{ "--heat": x / 50 } as CSSProperties}>
        <svg viewBox={`0 0 640 ${HEIGHT}`} role="img" aria-label={fall === null ? w.one : fill(w.gone, { move: percent(fall, 1) })} className="tank-chart" preserveAspectRatio="none">
          {bars.map((b, i) => (
            <g key={i} fill={b.close >= b.open ? "var(--up)" : "var(--down)"}>
              <rect x={26 + i * 30 + 8} y={y(b.high)} width={1.6} height={y(b.low) - y(b.high)} />
              <rect x={26 + i * 30} y={y(Math.max(b.open, b.close))} width={18} height={Math.max(3, Math.abs(y(b.open) - y(b.close)))} />
            </g>
          ))}
          <rect x={0} y={118} width={640} height={1.6} fill="var(--gold)" />
        </svg>
        <div className="tide" style={{ top: `${Math.min(101, (at / HEIGHT) * 100)}%` }}>
          <span aria-hidden className="tide-wave" />
          <span aria-hidden className="tide-wave tide-wave-2" />
          {fall !== null && (
            <p className="num tide-word">
              {copy.liquidationLabel} {Math.round(wall ?? 0).toLocaleString("en-US")}
            </p>
          )}
        </div>
        <svg key={x >= 20 ? Math.floor(x / 5) : 0} aria-hidden viewBox="0 0 1000 600" preserveAspectRatio="none" className={`cracks ${x >= 20 ? "cracks-on" : ""}`} style={{ opacity: Math.max(0, (x - 15) / 35) }}>
          <path d={CRACKS} vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="num tank-entry" style={{ top: `${(118 / HEIGHT) * 100}%` }}>
          {copy.entryLabel} 60,000
        </p>
        <span className="tag tag-example absolute right-5 top-5 z-10 md:right-12">{example}</span>
        <div className="shell tank-words">
          <BigTitle id="dial-title" text={copy.title} className="tank-title" />
          <div className="tank-grip">
            <span key={x} aria-hidden className={`display num tank-number ${x >= 20 ? "tank-shake" : ""}`} style={{ color: `color-mix(in oklab, var(--gold), #fff ${Math.min(100, x * 2)}%)` }}>
              {x}x
            </span>
            <div className="min-w-0 flex-1">
              <label className="block text-xl font-semibold">
                {copy.slider}: {x}x
                <input type="range" min={1} max={50} value={x} onChange={(e) => setX(+e.target.value)} className="slider slider-big w-full" />
              </label>
              <p className="min-h-8 text-xl font-semibold" aria-live="polite">
                {fall === null ? w.one : fill(w.gone, { move: percent(fall, 1) })}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="shell">
        <p className="lead mt-8 max-w-[62ch]">{copy.sub}</p>
        <div className="instrument mt-8 grid items-center gap-x-10 gap-y-6 p-6 md:p-9 lg:grid-cols-[1fr_2fr_1.2fr]">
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
            <span className="display num block text-6xl text-gold">{size === null ? "–" : rupees(Math.round(size / 100) * 100)}</span>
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
