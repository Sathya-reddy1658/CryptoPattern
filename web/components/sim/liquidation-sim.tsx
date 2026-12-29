"use client";

import { useId, useState } from "react";
import { PowderChart } from "@/components/chart/powder-chart";
import type { Locale } from "@/lib/contracts";
import { percent, rupees, shortDate } from "@/lib/ui/i18n";
import { accountAt, wipeOutDay, wipeOutPrice, type Side } from "@/lib/ui/money";
import survival from "@/lib/ui/mock/survival.json";

/** Row: open time, open, high, low, close. */
export type Month = number[][];

const START = 10_000;
const MAX = 50;

const copy = {
  en: {
    drag: "Drag the leverage",
    side: "Direction",
    long: "Long: price should rise",
    short: "Short: price should fall",
    account: "Account",
    wiped: (d: number) => `Wiped out on day ${d}`,
    safe: "Survived all 30 days",
    never: "At 1x you borrow nothing, so there is no forced exit. Price can still fall.",
    far: (p: string) => `Price only had to move ${p} against you.`,
    farSafe: (p: string) => `A ${p} move against you would have ended it. It did not come this month.`,
    line: "Wipe-out line",
    history: (n: string, total: string, lev: number, side: string) => `Real history: a ${lev}x ${side} held for 30 days survived from ${n} of ${total} start days.`,
    period: `Bitcoin daily prices, ${shortDate(survival.from)} to ${shortDate(survival.to)}. Start days overlap, so this shows the past and is not a forecast.`,
    another: "Try another real month",
    tally: "Months survived",
    assume: "Simple model: ₹10,000 in one trade, forced exit when 0.5% margin is left, no fees or funding. Real exchanges can close you earlier.",
    chart: "Bitcoin, 30 real days from",
    longWord: "long",
    shortWord: "short",
  },
  hinglish: {
    drag: "Slider se leverage badhao",
    side: "Direction",
    long: "Long: price badhna chahiye",
    short: "Short: price girna chahiye",
    account: "Account",
    wiped: (d: number) => `Din ${d} par account saaf`,
    safe: "Poore 30 din bach gaye",
    never: "1x par aapne kuch udhaar nahi liya, isliye zabardasti exit nahi hota. Price phir bhi gir sakta hai.",
    far: (p: string) => `Price ko bas ${p} ulta jaana tha.`,
    farSafe: (p: string) => `${p} ulta jaata toh khatam. Is mahine nahi gaya.`,
    line: "Account saaf line",
    history: (n: string, total: string, lev: number, side: string) => `Asli history: ${lev}x ${side}, 30 din tak. ${total} start dinon mein se ${n} baar account bacha.`,
    period: `Bitcoin ke daily prices, ${shortDate(survival.from)} se ${shortDate(survival.to)}. Start din overlap karte hain. Yeh beeta hua kal hai, forecast nahi.`,
    another: "Ek aur asli mahina dekho",
    tally: "Kitne mahine bache",
    assume: "Simple model: ek trade mein ₹10,000, 0.5% margin bachne par zabardasti exit, fees aur funding nahi. Asli exchange aapko pehle bhi nikaal sakta hai.",
    chart: "Bitcoin, asli 30 din,",
    longWord: "long",
    shortWord: "short",
  },
};

export function LiquidationSim({ locale, months, startAt = 10 }: { locale: Locale; months: Month[]; startAt?: number }) {
  const t = copy[locale];
  const id = useId();
  const [lev, setLev] = useState(startAt);
  const [side, setSide] = useState<Side>("long");
  const [month, setMonth] = useState(0);
  const [tally, setTally] = useState<boolean[]>([]);

  const [candleSets] = useState(() => months.map((m) => m.map(([, open, high, low, close]) => ({ open, high, low, close }))));
  const days = candleSets[month];
  const entry = days[0].open;
  const price = wipeOutPrice(entry, lev, side);
  const dead = wipeOutDay(days, lev, side);
  const end = dead === null ? accountAt(days[days.length - 1].close, entry, START, lev, side) : 0;
  const distance = price === null ? null : Math.abs(price / entry - 1);
  // One dot is ₹100 of the starting account. Gains are not drawn: the aim here is to survive.
  const alive = Math.min(100, Math.round(end / 100));
  const from = shortDate(months[month][0][0]);
  const kept = survival.survived[side][lev - 1];

  const next = () => {
    setTally((x) => [...x, dead === null]);
    setMonth((m) => (m + 1) % months.length);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:gap-10">
      <div>
        <p className="pb-2 text-base font-semibold">
          {t.chart} {from}
        </p>
        <PowderChart candles={days} label={`${t.chart} ${from}. ${dead === null ? t.safe : t.wiped(dead + 1)}.`} height={230}>
          {(l) => {
            const inView = price !== null && price > l.min && price < l.max;
            const y = inView ? l.y(price) : null;
            const x = dead === null ? null : l.x(dead) + l.slot / 2;
            return (
              <>
                {x !== null && <rect x={x} y="0" width={l.width - x} height={l.height} fill="var(--bg)" opacity="0.82" />}
                {y !== null && (
                  <>
                    <rect x="0" y={side === "long" ? y : 0} width={l.width} height={side === "long" ? l.height - y : y} fill="var(--p-down)" opacity="0.16" />
                    <path d={`M0 ${y}H${l.width}`} stroke="var(--p-accent)" strokeWidth="2.5" strokeDasharray="0.1 5" strokeLinecap="round" />
                    <text x="6" y={side === "long" ? Math.min(l.height - 6, y + 16) : Math.max(14, y - 7)} fontSize="13" fontWeight="700" fill="var(--p-accent)">
                      {t.line}
                    </text>
                  </>
                )}
              </>
            );
          }}
        </PowderChart>
        <div className="mt-5">
          <label htmlFor={`${id}-lev`} className="flex items-baseline justify-between gap-4">
            <span className="text-xl font-bold">{t.drag}</span>
            <span className="num text-4xl font-extrabold leading-none">{lev}x</span>
          </label>
          <input
            id={`${id}-lev`}
            type="range"
            min={1}
            max={MAX}
            value={lev}
            onChange={(e) => setLev(Number(e.target.value))}
            aria-valuetext={`${lev}x. ${dead === null ? t.safe : t.wiped(dead + 1)}`}
            className="slider mt-1"
            style={{ "--fill": `${((lev - 1) / (MAX - 1)) * 100}%` } as React.CSSProperties}
          />
          <fieldset className="mt-2">
            <legend className="sr-only">{t.side}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["long", "short"] as const).map((s) => (
                <label key={s} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-2 border-rule px-3 text-base font-semibold has-checked:border-current">
                  <input type="radio" name={`${id}-side`} className="size-5 accent-[var(--p-accent)]" checked={side === s} onChange={() => setSide(s)} />
                  {t[s]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div className="flex flex-col">
        <p className="text-base text-muted">{t.account}</p>
        <p className="num text-5xl font-extrabold leading-none">{dead === null ? rupees(Math.min(end, START)) + (end > START ? "+" : "") : rupees(0)}</p>
        <div aria-hidden="true" className="mt-4 grid max-w-sm grid-cols-[repeat(20,1fr)] gap-1.5">
          {Array.from({ length: 100 }, (_, i) => (
            <span
              key={i}
              className={`aspect-square rounded-full transition-[transform,background-color] duration-300 ${i < alive ? "bg-accent" : "scale-50 bg-rule"}`}
              style={{ transitionDelay: `${((i * 37) % 100) * 2}ms` }}
            />
          ))}
        </div>
        <div className="mt-5 min-h-[7.5rem]">
          <p className="text-2xl font-extrabold leading-tight" role="status">
            {dead === null ? t.safe : t.wiped(dead + 1)}
          </p>
          <p className="mt-1">{distance === null ? t.never : dead === null ? t.farSafe(percent(distance, 1)) : t.far(percent(distance, 1))}</p>
        </div>
        <button type="button" className="btn btn-solid mt-3 self-start" onClick={next}>
          {t.another}
        </button>
        {tally.length > 0 && (
          <p className="num mt-3 font-semibold">
            {t.tally}: {tally.filter(Boolean).length} / {tally.length}
          </p>
        )}
        <div className="mt-6 border-t border-rule pt-4">
          <p className="num text-lg font-semibold">{t.history(String(kept), String(survival.starts), lev, side === "long" ? t.longWord : t.shortWord)}</p>
          <p className="mt-2 text-base text-muted">{t.period}</p>
          <p className="mt-2 text-base text-muted">{t.assume}</p>
        </div>
      </div>
    </div>
  );
}
