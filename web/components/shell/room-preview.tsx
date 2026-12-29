"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import course from "@/content/course.json";
import type { FullSignal, Locale } from "@/lib/contracts";
import { useLivePrice, useLiveState, useSeries } from "@/lib/live-prices";
import { getSignals } from "@/lib/ui/api";
import { drawCandles } from "@/lib/ui/draw-candles";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { isOpen } from "@/lib/ui/signals";
import { progressStore } from "@/lib/ui/store";
import "./rooms.css";

export type RoomId = "signals" | "academy" | "paper";

const words = {
  en: {
    signals: { title: "Latest open signal", closed: "Latest signal", waiting: "Waiting for its entry price", active: "Running now", done: "Finished", open: "Whole signal", all: "All signals", none: "No open signal to show right now.", loading: "Loading", example: "Example", note: "For education, not financial advice", levels: ["Target 3", "Target 2", "Target 1", "Entry: get in here", "Stop: get out if wrong"] },
    academy: { title: "Your next lesson", finished: "You have finished every free lesson.", start: "Open lesson {n}", all: "All 40 lessons", done: "{n} of 40 lessons done", next: "Next: lesson {n}", stairs: "Eight levels as stairs. Finished ones are lit." },
    paper: { title: "Bitcoin, last hour", live: "Live", last: "Last price we have", wait: "Connecting to the exchange", open: "Practise with virtual money", chart: "Bitcoin price in one-minute candles" },
  },
  hinglish: {
    signals: { title: "Sabse naya open signal", closed: "Sabse naya signal", waiting: "Entry price ka wait", active: "Abhi chal raha hai", done: "Khatam", open: "Poora signal", all: "Saare signals", none: "Abhi dikhane ke liye koi open signal nahi.", loading: "Aa raha hai", example: "Example", note: "Seekhne ke liye, financial advice nahi", levels: ["Target 3", "Target 2", "Target 1", "Entry: yahan ghuso", "Stop: galat nikle to bahar"] },
    academy: { title: "Tumhara agla lesson", finished: "Saare free lesson ho gaye.", start: "Lesson {n} kholo", all: "Saare 40 lesson", done: "40 mein se {n} lesson ho gaye", next: "Agla: lesson {n}", stairs: "Aath level, seedhi ki tarah. Jo ho gaye woh jal rahe hain." },
    paper: { title: "Bitcoin, pichhla ek ghanta", live: "Live", last: "Hamare paas aakhri price", wait: "Exchange se jud rahe hain", open: "Virtual paise se practice karo", chart: "Bitcoin ka price, ek-ek minute ki candle" },
  },
};
type Words = (typeof words)["en"];

/** The living half of an open menu. */
export function RoomPreview({ id, locale, on, onLeave }: { id: RoomId; locale: Locale; on: boolean; onLeave: () => void }) {
  const w = words[locale];
  if (id === "signals") return <LatestSignal w={w.signals} locale={locale} onLeave={onLeave} />;
  if (id === "academy") return <Climb w={w.academy} locale={locale} onLeave={onLeave} />;
  // Prices are only followed while the menu is open.
  return on && <MovingChart w={w.paper} locale={locale} onLeave={onLeave} />;
}

function LatestSignal({ w, locale, onLeave }: { w: Words["signals"]; locale: Locale; onLeave: () => void }) {
  const [signal, setSignal] = useState<FullSignal | null | undefined>();
  useEffect(() => {
    let gone = false;
    getSignals({}).then(
      (r) => {
        const full = r.signals.filter((s): s is FullSignal => !s.locked && s.status !== "cancelled");
        if (!gone) setSignal(full.find(isOpen) ?? full[0] ?? null);
      },
      () => !gone && setSignal(null),
    );
    return () => {
      gone = true;
    };
  }, []);
  const all = (
    <Link href={href(locale, "/signals")} onClick={onLeave} className="link">
      {w.all}
    </Link>
  );
  if (!signal)
    return (
      <div>
        <p className="mb-4 text-lg text-muted">{signal === null ? w.none : w.loading}</p>
        {all}
      </div>
    );
  const prices = [signal.targets[2], signal.targets[1], signal.targets[0], signal.entry, signal.stop];
  return (
    <>
      <div>
        <p className="m-live-title">{isOpen(signal) ? w.title : w.closed}</p>
        <p className="display m-live-big">{signal.coin}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`tag ${signal.direction === "long" ? "tag-up" : "tag-down"}`}>{signal.direction === "long" ? "▲ LONG" : "▼ SHORT"}</span>
          {signal.example && <span className="tag tag-example">{w.example}</span>}
          <span className="font-semibold">{!isOpen(signal) ? w.done : signal.status === "waiting" ? w.waiting : w.active}</span>
        </p>
        <p className="m-live-doors">
          <Link href={href(locale, `/signals/${signal.id}`)} onClick={onLeave} className="btn btn-solid whitespace-nowrap">
            {w.open}
          </Link>
          {all}
        </p>
      </div>
      <div>
        <dl className="m-floors num">
          {prices.map((value, i) => (
            <div key={i}>
              <dt>{w.levels[i]}</dt>
              <dd>{Number(value).toLocaleString("en-US", { maximumFractionDigits: 8 })}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-muted">{w.note}</p>
      </div>
    </>
  );
}

const free = course.levels.flatMap((l) => l.lessons).filter((l) => l.access === "free");
function useNext() {
  const done = new Set(progressStore.use().lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
  return { done, next: free.find((l) => !done.has(l.slug)) };
}

/** One line for the phone menu. */
export function NextLessonLine({ locale }: { locale: Locale }) {
  const { next } = useNext();
  return next ? <span className="m-tile-note">{fill(words[locale].academy.next, { n: next.order })}</span> : null;
}

function Climb({ w, locale, onLeave }: { w: Words["academy"]; locale: Locale; onLeave: () => void }) {
  const { done, next } = useNext();
  const at = course.levels.findIndex((l) => l.lessons.some((x) => x.slug === next?.slug));
  return (
    <>
      <div>
        <p className="m-live-title">{next ? w.title : fill(w.done, { n: done.size })}</p>
        <p className="display m-live-lesson">{next ? next.title[locale] : w.finished}</p>
        {next && <p className="mt-3 max-w-[38ch]">{next.promise[locale]}</p>}
        <p className="m-live-doors">
          {next && (
            <Link href={href(locale, `/academy/${next.slug}`)} onClick={onLeave} className="btn btn-solid whitespace-nowrap">
              {fill(w.start, { n: next.order })}
            </Link>
          )}
          <Link href={href(locale, "/academy")} onClick={onLeave} className="link">
            {w.all}
          </Link>
        </p>
      </div>
      <div role="img" aria-label={w.stairs} className="m-climb-stairs">
        {course.levels.map((l, i) => {
          const share = l.lessons.filter((x) => done.has(x.slug)).length / l.lessons.length;
          return (
            <i key={l.level} data-at={i === at || undefined} data-pro={l.access === "pro" || undefined} style={{ "--i": i, "--share": share } as React.CSSProperties}>
              <b>{l.level}</b>
            </i>
          );
        })}
      </div>
    </>
  );
}

const SHOWN = 48;

/** One hour of Bitcoin, still moving. It says "Live" only while prices really arrive. */
function MovingChart({ w, locale, onLeave }: { w: Words["paper"]; locale: Locale; onLeave: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { empty } = useSeries("BTCUSDT", "1m", (s) => canvas.current && drawCandles(canvas.current, s.candles, SHOWN));
  const tick = useLivePrice("BTCUSDT", true);
  const { status } = useLiveState();
  const live = status === "live" && tick !== null;
  return (
    <>
      <div>
        <p className="m-live-title">{w.title}</p>
        <p className="display num m-live-big">{tick ? tick.price.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "..."}</p>
        <p className={`mt-3 font-semibold ${live ? "text-up" : "text-muted"}`}>{live ? w.live : tick ? w.last : w.wait}</p>
        <p className="m-live-doors">
          <Link href={href(locale, "/paper-trading")} onClick={onLeave} className="btn btn-solid whitespace-nowrap">
            {w.open}
          </Link>
        </p>
      </div>
      <canvas ref={canvas} role="img" aria-label={w.chart} className={`h-56 w-full transition-opacity duration-500 ${empty ? "opacity-0" : ""}`} />
    </>
  );
}
