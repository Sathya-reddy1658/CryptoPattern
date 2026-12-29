"use client";

import Link from "next/link";
import { useState } from "react";
import type { PatternCard } from "@/components/patterns/library";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import { Ladder } from "@/components/signals/ladder";
import type { FullSignal, Locale } from "@/lib/contracts";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { priceText } from "@/lib/ui/signals";

const [SIZE, FEES, ENTRY] = [22_700, 0.002, 60_000];

/** One road with three stops. The same example trade is learned, seen live and then run by the visitor. */
export function Steps({ copy, words: w, flag, signal, board, locale }: { copy: HomeCopy["scene6Steps"]; words: HomeWords["steps"]; flag: PatternCard; signal: FullSignal; board: BoardCopy; locale: Locale }) {
  const [at, setAt] = useState(0);
  const [built, setBuilt] = useState(62);
  const [price, setPrice] = useState(60_700);
  const step = copy.steps[at];
  const result = Math.round(SIZE * (price / ENTRY - 1 - FEES));
  return (
    <section aria-labelledby="steps-title" className="relative z-10 bg-[linear-gradient(180deg,transparent,#0c0f18_12%_88%,transparent)] py-20 md:py-28">
      <div className="shell">
        <h2 id="steps-title" className="max-w-[18ch]">
          {copy.title}
        </h2>
        <div role="group" aria-label={w.path} className="road mt-12">
          <span aria-hidden className="road-line">
            <span style={{ transform: `scaleX(${[0.17, 0.5, 1][at]})` }} />
          </span>
          {copy.steps.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={at === i} onClick={() => setAt(i)} className="road-stop">
              <span aria-hidden className={`road-dot ${i <= at ? "road-lit" : ""}`} />
              <span className={`display text-xl leading-tight sm:text-3xl md:text-5xl ${at === i ? "" : "text-muted"}`}>{s.title}</span>
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-x-16 gap-y-8 md:mt-12 lg:min-h-[27rem] lg:grid-cols-[1fr_1.25fr] lg:items-center">
          <div aria-live="polite">
            <p className="text-2xl font-semibold leading-snug md:text-3xl">{step.front}</p>
            <p className="lead mt-4 text-muted">{step.back}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link href={href(locale, step.button.href)} className="btn btn-solid">
                {step.button.label}
              </Link>
              {at === 2 ? (
                <Link href={`${href(locale, "/paper-trading")}?symbol=BTCUSDT`} className="link inline-flex min-h-11 items-center">
                  {w.paper}
                </Link>
              ) : (
                <button type="button" className="link min-h-11" onClick={() => setAt(at + 1)}>
                  {w.next}
                </button>
              )}
            </div>
          </div>
          <div key={step.id} className="step-in bg-[var(--night)] p-5 md:p-8">
            <p className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold">BTC, bull flag</span>
              <span className="tag tag-example">{board.example}</span>
            </p>
            {at === 0 && (
              <>
                <svg viewBox="0 0 160 90" preserveAspectRatio="none" role="img" aria-label="Bull flag" className="h-56 w-full md:h-64">
                  <g style={{ clipPath: `inset(0 ${100 - built}% 0 0)` }}>
                    <rect width={160} height={90} fill="transparent" />
                    <path d={flag.up} fill="var(--up)" />
                    <path d={flag.down} fill="var(--down)" />
                    <path d={flag.lines} stroke="var(--gold)" strokeWidth={2.5} fill="none" vectorEffect="non-scaling-stroke" />
                  </g>
                </svg>
                <ol className="mt-3 grid grid-cols-3 text-center font-semibold">
                  {w.parts.map((p, i) => (
                    <li key={p} className={built > [18, 42, 74][i] ? "text-gold" : "text-muted"}>
                      {p}
                    </li>
                  ))}
                </ol>
                <label className="mt-2 grid items-center gap-x-4 sm:grid-cols-[auto_1fr]">
                  {w.build}
                  <input type="range" min={8} max={100} value={built} onChange={(e) => setBuilt(+e.target.value)} className="slider w-full" />
                </label>
              </>
            )}
            {at === 1 && (
              <>
                <SignalHead signal={{ ...signal, example: false }} copy={board} />
                <div className="mb-5 mt-2">
                  <StatusLine signal={signal} copy={board} />
                </div>
                <Ladder signal={signal} price={price} names={board.names} words={board.words} size="h-60" />
                <p className="mt-4">{w.seen}</p>
              </>
            )}
            {at === 2 && (
              <div className="num">
                <p className="text-muted">{w.size}</p>
                <p className={`display mt-3 text-6xl md:text-7xl ${result >= 0 ? "text-up" : "text-[var(--down-text)]"}`} aria-live="polite">
                  {result >= 0 ? "+" : "−"}₹{Math.abs(result).toLocaleString("en-IN")}
                </p>
                <p className="mt-1">{w.profit}</p>
                <label className="mt-7 block">
                  <span className="flex justify-between font-semibold">
                    {w.price} <span>{priceText(price)}</span>
                  </span>
                  <input type="range" min={58_800} max={64_200} step={50} value={price} onChange={(e) => setPrice(+e.target.value)} className="slider w-full" />
                </label>
                <p className="flex justify-between text-base">
                  <span className="text-[var(--down-text)]">{board.names.stop} 58,800</span>
                  <span className="text-up">TP3 64,200</span>
                </p>
              </div>
            )}
          </div>
        </div>
        <Link href={href(locale, copy.button.href)} className="link mt-10 inline-flex min-h-11 items-center">
          {copy.button.label}
        </Link>
      </div>
    </section>
  );
}
