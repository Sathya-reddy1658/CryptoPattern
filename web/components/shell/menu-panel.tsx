"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MiniChart } from "@/components/academy/mini-chart";
import course from "@/content/course.json";
import type { Candle, FullSignal, Locale } from "@/lib/contracts";
import { useLivePrice, useLiveState, useSeries } from "@/lib/live-prices";
import { getSignals } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { isOpen } from "@/lib/ui/signals";
import { progressStore } from "@/lib/ui/store";

const words = {
  en: {
    signals: { title: "Latest open signal", closed: "Latest signal", waiting: "Waiting for entry", active: "Running", done: "Finished", open: "Whole signal", none: "No open signal to show right now.", loading: "Loading", entry: "Entry", stop: "Stop", example: "Example", note: "For education, not financial advice", links: [["/signals", "All signals"], ["/results", "Every closed trade"], ["/how-to-use", "How to use a signal"]] },
    academy: { title: "Your next lesson", all: "You have finished every free lesson.", start: "Open lesson {n}", number: "Lesson {n} of 40", links: [["/academy", "All 40 lessons"], ["/academy/patterns", "45 patterns"], ["/academy/glossary", "Glossary"], ["/academy/guides", "Guides"]] },
    paper: { title: "Bitcoin, last hour", live: "Live", last: "Last price we have", wait: "Connecting to the exchange", open: "Practise with virtual money", chart: "Bitcoin price in one-minute candles", links: [["/paper-trading", "Paper trading"], ["/journal", "Trade journal"], ["/tools", "Calculators"]] },
  },
  hinglish: {
    signals: { title: "Sabse naya open signal", closed: "Sabse naya signal", waiting: "Entry ka wait", active: "Chal raha hai", done: "Khatam", open: "Poora signal", none: "Abhi dikhane ke liye koi open signal nahi.", loading: "Aa raha hai", entry: "Entry", stop: "Stop", example: "Example", note: "Seekhne ke liye, financial advice nahi", links: [["/signals", "Saare signals"], ["/results", "Har band trade"], ["/how-to-use", "Signal kaise use karein"]] },
    academy: { title: "Tumhara agla lesson", all: "Saare free lesson ho gaye.", start: "Lesson {n} kholo", number: "40 mein se lesson {n}", links: [["/academy", "Saare 40 lesson"], ["/academy/patterns", "45 pattern"], ["/academy/glossary", "Shabdon ka matlab"], ["/academy/guides", "Guides"]] },
    paper: { title: "Bitcoin, pichhla ek ghanta", live: "Live", last: "Hamare paas aakhri price", wait: "Exchange se jud rahe hain", open: "Virtual paise se practice karo", chart: "Bitcoin ka price, ek-ek minute ki candle", links: [["/paper-trading", "Paper trading"], ["/journal", "Trade journal"], ["/tools", "Calculators"]] },
  },
};

/** One live thing on the left, the pages of that room on the right. */
export function MenuPanel({ id, locale, takeFocus, onLeave }: { id: "signals" | "academy" | "paper"; locale: Locale; takeFocus: boolean; onLeave: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  // Opened from the keyboard: carry on inside.
  useEffect(() => {
    if (takeFocus) list.current?.querySelector("a")?.focus();
  }, [takeFocus]);
  const w = words[locale];
  return (
    <div className="shell grid grid-cols-[1.7fr_1fr] gap-x-16 py-9" data-room={id === "paper" ? "signals" : id}>
      <div className="min-h-52">
        {id === "signals" && <LatestSignal w={w.signals} locale={locale} onLeave={onLeave} />}
        {id === "academy" && <NextLesson w={w.academy} locale={locale} onLeave={onLeave} />}
        {id === "paper" && <MovingChart w={w.paper} locale={locale} onLeave={onLeave} />}
      </div>
      <ul ref={list} className="border-l border-rule pl-10">
        {w[id].links.map(([to, label]) => (
          <li key={to}>
            <Link href={href(locale, to)} onClick={onLeave} className="display flex min-h-12 items-center text-2xl hover:text-gold">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LatestSignal({ w, locale, onLeave }: { w: (typeof words)["en"]["signals"]; locale: Locale; onLeave: () => void }) {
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
  if (!signal) return <p className="text-lg text-muted">{signal === null ? w.none : w.loading}</p>;
  const levels: [string, string, string][] = [
    ["TP3", signal.targets[2], "text-up"],
    ["TP2", signal.targets[1], "text-up"],
    ["TP1", signal.targets[0], "text-up"],
    [w.entry, signal.entry, "text-gold"],
    [w.stop, signal.stop, "text-[var(--down-text)]"],
  ];
  return (
    <div className="grid grid-cols-[1fr_1fr] gap-x-12">
      <div>
        <p className="font-semibold text-muted">{isOpen(signal) ? w.title : w.closed}</p>
        <p className="mt-2 flex flex-wrap items-center gap-3">
          <span className="display text-5xl">{signal.coin}</span>
          <span className={`tag ${signal.direction === "long" ? "tag-up" : "tag-down"}`}>{signal.direction === "long" ? "▲ LONG" : "▼ SHORT"}</span>
          {signal.example && <span className="tag tag-example">{w.example}</span>}
        </p>
        <p className="mt-2">{!isOpen(signal) ? w.done : signal.status === "waiting" ? w.waiting : w.active}</p>
        <Link href={href(locale, `/signals/${signal.id}`)} onClick={onLeave} className="btn btn-solid mt-5 whitespace-nowrap">
          {w.open}
        </Link>
      </div>
      <div>
        <dl className="num">
          {levels.map(([name, value, tone]) => (
            <div key={name} className="flex min-h-9 items-center justify-between border-b border-rule text-lg">
              <dt className={`font-semibold ${tone}`}>{name}</dt>
              <dd>{Number(value).toLocaleString("en-US", { maximumFractionDigits: 8 })}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted">{w.note}</p>
      </div>
    </div>
  );
}

const free = course.levels.flatMap((l) => l.lessons).filter((l) => l.access === "free");

function NextLesson({ w, locale, onLeave }: { w: (typeof words)["en"]["academy"]; locale: Locale; onLeave: () => void }) {
  const done = new Set(progressStore.use().lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
  const next = free.find((l) => !done.has(l.slug));
  if (!next) return <p className="text-lg">{w.all}</p>;
  return (
    <div className="grid grid-cols-[1fr_1fr] items-center gap-x-12">
      <div>
        <p className="num font-semibold text-muted">
          {w.title} · {fill(w.number, { n: next.order })}
        </p>
        <p className="display mt-2 text-4xl leading-tight">{next.title[locale]}</p>
        <p className="mt-3 max-w-[40ch]">{next.promise[locale]}</p>
        <Link href={href(locale, `/academy/${next.slug}`)} onClick={onLeave} className="btn btn-solid mt-5 whitespace-nowrap">
          {fill(w.start, { n: next.order })}
        </Link>
      </div>
      <MiniChart seed={next.order} className="h-48 w-full" />
    </div>
  );
}

const SHOWN = 60;

/** One hour of Bitcoin, still moving. It says "Live" only while prices really arrive. */
function MovingChart({ w, locale, onLeave }: { w: (typeof words)["en"]["paper"]; locale: Locale; onLeave: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { empty } = useSeries("BTCUSDT", "1m", (s) => canvas.current && draw(canvas.current, s.candles.slice(-SHOWN)));
  const tick = useLivePrice("BTCUSDT", true);
  const { status } = useLiveState();
  const live = status === "live" && tick !== null;
  return (
    <div className="grid grid-cols-[1fr_1.4fr] items-center gap-x-12">
      <div>
        <p className="font-semibold text-muted">{w.title}</p>
        <p className="display num mt-2 text-5xl">{tick ? tick.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "..."}</p>
        <p className={`mt-1 ${live ? "text-up" : "text-muted"}`}>{live ? w.live : tick ? w.last : w.wait}</p>
        <Link href={href(locale, "/paper-trading")} onClick={onLeave} className="btn btn-solid mt-5 whitespace-nowrap">
          {w.open}
        </Link>
      </div>
      <canvas ref={canvas} role="img" aria-label={w.chart} className={`h-48 w-full transition-opacity duration-500 ${empty ? "opacity-0" : ""}`} />
    </div>
  );
}

function draw(el: HTMLCanvasElement, candles: Candle[]) {
  const c = el.getContext("2d");
  if (!c || !candles.length) return;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [el.clientWidth, el.clientHeight];
  if (el.width !== w * scale || el.height !== h * scale) Object.assign(el, { width: w * scale, height: h * scale });
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  const bars = candles.map((k) => ({ open: Number(k.open), high: Number(k.high), low: Number(k.low), close: Number(k.close) }));
  const low = Math.min(...bars.map((b) => b.low));
  const high = Math.max(...bars.map((b) => b.high));
  const y = (p: number) => 8 + ((high - p) / (high - low || 1)) * (h - 16);
  const slot = w / SHOWN;
  bars.forEach((b, i) => {
    const x = i * slot;
    c.fillStyle = b.close >= b.open ? "#19f58c" : "#ff4a68";
    c.fillRect(x + slot / 2 - 0.5, y(b.high), 1, Math.max(1, y(b.low) - y(b.high)));
    c.fillRect(x + slot * 0.18, y(Math.max(b.open, b.close)), slot * 0.64, Math.max(1.5, Math.abs(y(b.open) - y(b.close))));
  });
  const last = bars[bars.length - 1].close;
  c.strokeStyle = "#ffc53d";
  c.setLineDash([4, 4]);
  c.beginPath();
  c.moveTo(0, y(last));
  c.lineTo(w, y(last));
  c.stroke();
  c.setLineDash([]);
}
