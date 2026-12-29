"use client";

import { useEffect, useState } from "react";
import { Bars, scale } from "@/components/scenes/bars";
import type { Locale } from "@/lib/contracts";
import { motionAllowed } from "@/lib/ui/motion";
import { lost, text, won } from "./demo-trade";

const own = {
  en: { next: "Next candle", play: "Let it run", pause: "Pause", close: "Close it", again: "Another day", hidden: "Still hidden", flat: "No trade open", over: "That was the whole day.", in: "{side} from {price}", virtual: "Virtual money, 10,000 USDT a trade" },
  hinglish: { next: "Agli candle", play: "Chalne do", pause: "Roko", close: "Band karo", again: "Doosra din", hidden: "Abhi chhupa hai", flat: "Koi trade khula nahi", over: "Poora din khatam.", in: "{side}, {price} se", virtual: "Nakli paisa, har trade 10,000 USDT" },
};
/** Two made-up days. The second starts the same and ends the other way. */
const DAYS = [won, [...lost, ...lost.slice(-5).map((b, i) => ({ open: b.open - 1500 - i * 40, close: b.close - 1450 - i * 40, high: b.high - 1420 - i * 40, low: b.low - 1550 - i * 40 }))]];
const START = 15;
const SIZE = 10_000;

/** Market replay, in small: the rest of the day stays behind a curtain until you ask for the next candle. */
export function ReplayRoom({ locale, example }: { locale: Locale; example: string }) {
  const t = own[locale];
  const [day, setDay] = useState(0);
  const [shown, setShown] = useState(START);
  const [head, setHead] = useState(START);
  const [running, setRunning] = useState(false);
  const [trade, setTrade] = useState<{ side: 1 | -1; price: number } | null>(null);
  const [booked, setBooked] = useState(0);
  const bars = DAYS[day];
  const room = won.length;
  const over = shown >= bars.length;
  // The new candle forms, instead of just being there.
  useEffect(() => {
    if (head >= shown) return;
    const still = !motionAllowed();
    const frame = requestAnimationFrame(() => setHead((h) => (still ? shown : Math.min(shown, h + 0.09))));
    return () => cancelAnimationFrame(frame);
  }, [head, shown]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () =>
        setShown((n) => {
          if (n + 1 >= bars.length) setRunning(false);
          return Math.min(bars.length, n + 1);
        }),
      520,
    );
    return () => clearInterval(timer);
  }, [running, bars]);
  const last = bars[shown - 1].close;
  const open = trade ? (last / trade.price - 1) * trade.side * SIZE : 0;
  const total = booked + open;
  const lows = Math.min(...bars.map((b) => b.low));
  const y = scale(Math.min(55_300, lows), 64_600, 0.03);
  const slot = 100 / room;
  const again = () => {
    setDay((d) => (d + 1) % DAYS.length);
    setShown(START);
    setHead(START);
    setTrade(null);
    setBooked(0);
    setRunning(false);
  };
  const close = () => {
    setBooked(total);
    setTrade(null);
  };
  const edge = over && head >= shown ? 100 : Math.min(100, head * slot);
  return (
    <div className="stage">
      <div className="stage-floor">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
          {trade && <path d={`M0 ${y(trade.price)}H${edge}`} stroke="#fff" strokeWidth={2} strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />}
          <Bars bars={bars} head={head} slot={slot} y={y} />
        </svg>
        <div className="stage-curtain" style={{ transform: `translateX(${edge}%)` }}>
          <span className="stage-word">{t.hidden}</span>
        </div>
        <span className="tag tag-example absolute left-4 top-4">{example}</span>
      </div>
      <div className="stage-desk">
        <div aria-live="polite" className="num">
          <p className={`display text-5xl md:text-6xl ${total > 0.5 ? "text-up" : total < -0.5 ? "text-[var(--down-text)]" : ""}`}>
            {total > 0.5 ? "+" : total < -0.5 ? "−" : ""}
            {text(Math.abs(total))} <span className="text-2xl">USDT</span>
          </p>
          <p className="mt-2">{over ? t.over : trade ? t.in.replace("{side}", trade.side > 0 ? "Long" : "Short").replace("{price}", text(trade.price)) : t.flat}</p>
        </div>
        <div className="stage-keys">
          {trade ? (
            <button type="button" className="min-h-14 bg-fg px-6 text-lg font-bold text-black" onClick={close}>
              {t.close}
            </button>
          ) : (
            ([1, -1] as const).map((side) => (
              <button key={side} type="button" disabled={over} onClick={() => setTrade({ side, price: last })} className={`min-h-14 px-6 text-lg font-bold text-black disabled:opacity-40 ${side === 1 ? "bg-up" : "bg-down"}`}>
                {side === 1 ? "▲ Long" : "▼ Short"}
              </button>
            ))
          )}
        </div>
        <div className="stage-keys">
          {over ? (
            <button type="button" className="btn btn-solid" onClick={again}>
              {t.again}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-solid" onClick={() => setShown((n) => Math.min(bars.length, n + 1))}>
                {t.next}
              </button>
              <button type="button" className="btn btn-line" onClick={() => setRunning(!running)}>
                {running ? t.pause : t.play}
              </button>
            </>
          )}
        </div>
      </div>
      <p className="mt-4 text-muted">{t.virtual}</p>
    </div>
  );
}
