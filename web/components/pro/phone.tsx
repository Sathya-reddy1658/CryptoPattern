"use client";

import { useEffect, useRef, useState } from "react";
import { Bars, scale } from "@/components/scenes/bars";
import { LogoMark } from "@/components/shell/logo";
import type { Locale } from "@/lib/contracts";
import { motionAllowed } from "@/lib/ui/motion";
import { AT, ENTRY, lost, STOP, TARGETS, won } from "./demo-trade";

/** The same words our signal emails use. */
const own = {
  en: {
    created: ["New signal", "Entry 60,000. Stop 58,800. Targets 61,200 / 62,400 / 64,200."],
    entry: ["Entry reached", "Price 60,000. Stop 58,800."],
    tp2: ["TP2 hit, another quarter closed", "Price 62,400. Stop now 61,200."],
    tp3: ["TP3 hit, trade finished", "Price 64,200. Result after fees +3.55%."],
    stopped: ["Stop hit, trade finished", "Price 58,800. Result after fees −2.20%."],
    win: "It runs",
    lose: "It fails",
    drag: "Drag through the trade",
    play: "Play it",
    empty: "No emails yet",
  },
  hinglish: {
    created: ["Naya signal", "Entry 60,000. Stop 58,800. Targets 61,200 / 62,400 / 64,200."],
    entry: ["Entry aa gayi", "Price 60,000. Stop 58,800."],
    tp2: ["TP2 hit, ek chauthai aur close", "Price 62,400. Abhi stop 61,200."],
    tp3: ["TP3 hit, trade khatam", "Price 64,200. Fees ke baad result +3.55%."],
    stopped: ["Stop hit, trade khatam", "Price 58,800. Fees ke baad result −2.20%."],
    win: "Chal gaya",
    lose: "Fail hua",
    drag: "Trade ko aage peeche kheencho",
    play: "Chalao",
    empty: "Abhi koi email nahi",
  },
};
const FROM = 14;
const y = scale(55_300, 64_500, 0.02);

/** A trade and a phone. Each time something happens on the chart, an email lands. The switch really silences it. */
export function Phone({ sample, example, label, quiet, locale }: { sample: { subject: string; body: string }; example: string; label: string; quiet: string; locale: Locale }) {
  const t = own[locale];
  const [on, setOn] = useState(true);
  const [good, setGood] = useState(true);
  const [head, setHead] = useState<number>(AT.tp1 + 1);
  const [playing, setPlaying] = useState(false);
  const bars = good ? won : lost;
  const end = bars.length;
  const at = Math.min(head, end);

  const box = useRef<HTMLDivElement>(null);
  // Plays once by itself when it is first seen.
  useEffect(() => {
    const el = box.current;
    if (!el || !motionAllowed()) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        setHead(FROM);
        setPlaying(true);
      },
      { threshold: 0.5 },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    let before = 0;
    let frame = requestAnimationFrame(function step(now) {
      const by = before ? (now - before) / 1000 : 0;
      before = now;
      setHead((h) => {
        const next = Math.min(end, h + by * 3.6);
        if (next >= end) setPlaying(false);
        return next;
      });
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, end]);
  const play = (which: boolean) => {
    setGood(which);
    setHead(motionAllowed() ? FROM : (which ? won : lost).length);
    setPlaying(motionAllowed());
  };

  const mails = [
    { id: "created", at: AT.created, head: `BTC long: ${t.created[0]}`, body: t.created[1], price: ENTRY, tone: "var(--gold)" },
    { id: "entry", at: AT.entry, head: `BTC long: ${t.entry[0]}`, body: t.entry[1], price: ENTRY, tone: "var(--gold)" },
    ...(good
      ? [
          { id: "tp1", at: AT.tp1, head: sample.subject, body: sample.body, price: TARGETS[0], tone: "var(--up)" },
          { id: "tp2", at: AT.tp2, head: `BTC long: ${t.tp2[0]}`, body: t.tp2[1], price: TARGETS[1], tone: "var(--up)" },
          { id: "tp3", at: AT.tp3, head: `BTC long: ${t.tp3[0]}`, body: t.tp3[1], price: TARGETS[2], tone: "var(--up)" },
        ]
      : [{ id: "stopped", at: AT.stopped, head: `BTC long: ${t.stopped[0]}`, body: t.stopped[1], price: STOP, tone: "var(--down)" }]),
  ];
  const here = mails.filter((m) => at >= m.at);
  const slot = 100 / won.length;
  return (
    <div ref={box} className="post">
      <div className="post-chart">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tag tag-example">{example}</span>
          <div role="group" className="ml-auto flex gap-2">
            <button type="button" className="chip" aria-pressed={good} onClick={() => play(true)}>
              {t.win}
            </button>
            <button type="button" className="chip" aria-pressed={!good} onClick={() => play(false)}>
              {t.lose}
            </button>
          </div>
        </div>
        <div className="relative mt-5 h-64 md:h-[23rem]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
            {[...TARGETS, ENTRY, STOP].map((p, i) => (
              <path key={p} d={`M${slot * 21} ${y(p)}H100`} stroke={i < 3 ? "var(--up)" : i === 3 ? "var(--gold)" : "var(--down)"} strokeWidth={1.5} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
            ))}
            <Bars bars={bars} head={at} slot={slot} y={y} />
          </svg>
          {here.map((m) => (
            <span key={`${good}${m.id}`} aria-hidden className="post-ping" style={{ left: `${(m.at - 0.5) * slot}%`, top: `${y(m.price)}%`, color: m.tone }} />
          ))}
        </div>
        <label className="mt-2 block font-semibold">
          {t.drag}
          <input
            type="range"
            min={FROM}
            max={end}
            step={0.1}
            value={at}
            className="slider w-full"
            onChange={(e) => {
              setPlaying(false);
              setHead(Number(e.target.value));
            }}
          />
        </label>
      </div>
      <div className="post-phone-room">
        <div className="post-phone" key={on ? here.length : 0} data-buzz={on && here.length > 0}>
          <span aria-hidden className="post-speaker" />
          <ul className="post-list" aria-live="polite">
            {on &&
              [...here].reverse().map((m, i) => (
                <li key={m.id} className={i === 0 ? "post-mail post-new" : "post-mail"} style={{ borderColor: m.tone }}>
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#5a4a2c]">
                    <LogoMark className="h-4" /> Crypto Pattern
                  </span>
                  <strong className="mt-1 block text-lg leading-snug">{m.head}</strong>
                  <span className="num block leading-snug">{m.body}</span>
                </li>
              ))}
            {(!on || here.length === 0) && <li className="grid h-full place-items-center px-4 text-center text-lg text-muted">{on ? t.empty : quiet}</li>}
          </ul>
        </div>
        <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)} className="mt-8 flex min-h-12 items-center gap-4 text-left text-lg font-semibold">
          <span aria-hidden className={`flex h-9 w-16 shrink-0 p-1 transition-colors ${on ? "bg-gold" : "bg-white/20"}`}>
            <span className={`h-full w-7 bg-black transition-transform ${on ? "translate-x-7" : ""}`} />
          </span>
          {label}
        </button>
      </div>
    </div>
  );
}
