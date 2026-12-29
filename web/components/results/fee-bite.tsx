"use client";

import { useState, type CSSProperties } from "react";
import { BigTitle } from "@/components/home/lower/big-title";
import type { Locale } from "@/lib/contracts";
import { rupees } from "@/lib/ui/i18n";
import { signedPercent } from "@/lib/ui/signals";

/** The same 0.2% that comes off every trade on this page. */
const FEE = 0.002;
const MONEY = 10_000;
/** The picture shows one percent either way. */
const REACH = 0.01;

const own = {
  en: {
    title: "The fee eats first.",
    text: "The exchange takes a fee on every trade, win or lose. We take it off before we show a result.",
    drag: "Drag how far the price moves",
    price: "Price move",
    fee: "Fee",
    zero: "Zero",
    tag: "Example: a ₹10,000 trade",
    won: ["Price gave you ", ". The fee took ", ". You keep ", "."],
    ate: ["Price gave you ", ". The fee is ", ". So this “win” lost you ", "."],
    lost: ["Price took ", ". The fee took ", " more. You lost ", "."],
    even: ["Price gave you ", ". The fee took ", ". Nothing left: ", "."],
  },
  hinglish: {
    title: "Pehla kaur fees ka.",
    text: "Exchange har trade par fees leta hai, jeeto ya haaro. Hum result dikhane se pehle woh kaat dete hain.",
    drag: "Kheencho, price kitna hila",
    price: "Price ka farak",
    fee: "Fees",
    zero: "Zero",
    tag: "Example: ₹10,000 ka trade",
    won: ["Price ne diya ", ". Fees le gayi ", ". Tumhare haath aaya ", "."],
    ate: ["Price ne diya ", ". Fees hai ", ". Yaani is “jeet” mein gaya ", "."],
    lost: ["Price le gaya ", ". Fees upar se ", ". Kul gaya ", "."],
    even: ["Price ne diya ", ". Fees le gayi ", ". Bacha ", "."],
  },
};

/** One measured bar on the zero line. The fee takes its part, and sometimes that is all of it. */
export function FeeBite({ locale }: { locale: Locale }) {
  const t = own[locale];
  const [move, setMove] = useState(0.006);
  const left = Math.round((move - FEE) * 1e5) / 1e5;
  const say = move < 0 ? t.lost : left > 0 ? t.won : left < 0 ? t.ate : t.even;
  const numbers = [Math.abs(move) * MONEY, FEE * MONEY, Math.abs(left) * MONEY];
  const h = (v: number) => `${(Math.min(Math.abs(v), REACH + FEE) / REACH) * 41}%`;
  return (
    <section aria-labelledby="fee-title" className="bite">
      <div className="shell bite-grid">
        <div>
          <BigTitle id="fee-title" text={t.title} className="max-w-[8ch]" />
          <p className="lead mt-5 max-w-[36ch]">{t.text}</p>
        </div>
        <div className="min-w-0">
          <div aria-hidden className="bite-stage num" style={{ "--fee": h(FEE) } as CSSProperties}>
            <span className="tag tag-example absolute left-0 top-0">{t.tag}</span>
            <span className="bite-zero">{t.zero}</span>
            <div className="bite-block" data-side={move < 0 ? "down" : "up"} style={{ height: h(move) }}>
              <b>{signedPercent(move)}</b>
            </div>
            {/* The fee comes off the top of a win, and is added under a loss. */}
            <div className="bite-fee" style={move > 0 ? { bottom: `calc(50% + ${h(move)} - var(--fee))` } : { top: `calc(50% + ${h(move)})` }}>
              <i />
              <b>
                {t.fee} {rupees(FEE * MONEY)}
              </b>
            </div>
          </div>
        </div>
        <div className="bite-hand">
          <label className="block text-xl font-semibold">
            {t.drag}
            <input type="range" min={-20} max={20} value={Math.round(move * 2000)} onChange={(e) => setMove(Number(e.target.value) / 2000)} aria-valuetext={signedPercent(move)} className="slider bite-slider block w-full" />
          </label>
          <p className="say num mt-3 min-h-[3.8em]" aria-live="polite">
            {say.map((part, i) => (
              <span key={i}>
                {part}
                {i < 3 && <b className={i === 1 ? "text-gold" : i === 2 ? (left < 0 ? "text-[var(--down-text)]" : left > 0 ? "text-up" : "") : ""}>{rupees(numbers[i])}</b>}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
