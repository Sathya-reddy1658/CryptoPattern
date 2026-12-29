"use client";

import Link from "next/link";
import { useRef, useState, type FocusEvent } from "react";
import type { PatternCard } from "@/components/patterns/library";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import { Ladder } from "@/components/signals/ladder";
import type { FullSignal, Locale } from "@/lib/contracts";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { priceText } from "@/lib/ui/signals";
import { BigTitle } from "./lower/big-title";
import { goTo, useMoving, useScrub } from "./lower/scrub";

const [SIZE, FEES, ENTRY] = [22_700, 0.002, 60_000];
/** The line that runs behind all three stops, as one price path. */
const PATH = "M0 610 120 560 210 600 330 470 430 520 560 360 640 410 760 330 900 390 1030 300 1130 350 1290 210 1400 270 1520 180 1660 250 1790 150 1900 205 2060 110 2180 160 2330 70 2460 120 2600 40";

/** Three stops on one ride. On a computer the page turns sideways and the scroll drives it; on a phone they follow each other. */
export function Steps({ copy, words: w, flag, signal, board, locale }: { copy: HomeCopy["scene6Steps"]; words: HomeWords["steps"]; flag: PatternCard; signal: FullSignal; board: BoardCopy; locale: Locale }) {
  const [built, setBuilt] = useState(62);
  const [price, setPrice] = useState(60_700);
  const result = Math.round(SIZE * (price / ENTRY - 1 - FEES));
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const moving = useMoving();
  useScrub(root, moving, ({ pin }) => {
    const t = track.current;
    if (!t) return;
    const room = t.scrollWidth - t.clientWidth;
    t.style.transform = room > 0 ? `translate3d(${(-pin * room).toFixed(1)}px, 0, 0)` : "";
    t.style.setProperty("--ride", pin.toFixed(4));
    if (line.current) line.current.style.strokeDashoffset = (1 - Math.min(1, 0.22 + pin * 0.8)).toFixed(4);
  });
  /** Tab reaches a stop that is off the screen: ride there. */
  const reach = (e: FocusEvent, i: number) => {
    if (e.target.matches(":focus-visible") && moving && window.innerWidth >= 1024) goTo(root.current, i / 2);
  };
  const scenes = [
    <div key="learn">
      <svg viewBox="0 0 160 90" preserveAspectRatio="none" role="img" aria-label="Bull flag" className="h-52 w-full md:h-[19rem]">
        <g style={{ clipPath: `inset(0 ${100 - built}% 0 0)` }}>
          <rect width={160} height={90} fill="transparent" />
          <path d={flag.up} fill="var(--up)" />
          <path d={flag.down} fill="var(--down)" />
          <path d={flag.lines} stroke="var(--gold)" strokeWidth={3} fill="none" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <ol className="mt-3 grid grid-cols-3 text-center text-lg font-semibold">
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
    </div>,
    <div key="see">
      <SignalHead signal={{ ...signal, example: false }} copy={board} />
      <div className="mb-5 mt-2">
        <StatusLine signal={signal} copy={board} />
      </div>
      <Ladder signal={signal} price={price} names={board.names} words={board.words} size="h-60 md:h-64" />
      <p className="mt-4">{w.seen}</p>
    </div>,
    <div key="run" className="num">
      <p className="text-muted">{w.size}</p>
      <p className={`display mt-3 text-7xl md:text-8xl ${result >= 0 ? "text-up" : "text-[var(--down-text)]"}`} aria-live="polite">
        {result >= 0 ? "+" : "−"}₹{Math.abs(result).toLocaleString("en-IN")}
      </p>
      <p className="mt-2">{w.profit}</p>
      <label className="mt-7 block">
        <span className="flex justify-between text-lg font-semibold">
          {w.price} <span>{priceText(price)}</span>
        </span>
        <input type="range" min={58_800} max={64_200} step={50} value={price} onChange={(e) => setPrice(+e.target.value)} className="slider w-full" />
      </label>
      <p className="flex justify-between text-base">
        <span className="text-[var(--down-text)]">{board.names.stop} 58,800</span>
        <span className="text-up">TP3 64,200</span>
      </p>
      <Link href={`${href(locale, "/paper-trading")}?symbol=BTCUSDT`} className="link mt-4 inline-flex min-h-11 items-center">
        {w.paper}
      </Link>
    </div>,
  ];
  return (
    <section ref={root} aria-labelledby="steps-title" data-moving={moving} className="ride relative z-10">
      <div className="ride-screen">
        <div className="shell ride-head">
          <BigTitle id="steps-title" text={copy.title} className="ride-title" />
        </div>
        <div ref={track} className="ride-track">
          <svg aria-hidden viewBox="0 0 2600 680" preserveAspectRatio="none" className="ride-line">
            <path d={PATH} className="ride-line-back" />
            <path ref={line} d={PATH} pathLength={1} className="ride-line-front" />
          </svg>
          {copy.steps.map((step, i) => (
            <article key={step.id} className="ride-stop" onFocus={(e) => reach(e, i)}>
              <span aria-hidden className="ride-number">
                {i + 1}
              </span>
              <div className="relative">
                <h3 className="big-3">{step.title}</h3>
                <p className="mt-4 max-w-[24ch] text-xl font-semibold leading-snug md:text-2xl">{step.front}</p>
                <p className="mt-3 max-w-[36ch] text-lg text-muted">{step.back}</p>
                <Link href={href(locale, step.button.href)} className="btn btn-solid mt-6">
                  {step.button.label}
                </Link>
              </div>
              <div className="ride-card">
                <p className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold">BTC, bull flag</span>
                  <span className="tag tag-example">{board.example}</span>
                </p>
                {scenes[i]}
              </div>
            </article>
          ))}
        </div>
        <div className="shell ride-foot">
          <Link href={href(locale, copy.button.href)} className="link inline-flex min-h-11 items-center">
            {copy.button.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
