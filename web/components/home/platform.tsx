"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { MiniChart } from "@/components/academy/mini-chart";
import type { PatternCard } from "@/components/patterns/library";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import { Ladder } from "@/components/signals/ladder";
import type { FullSignal, Locale } from "@/lib/contracts";
import { useLivePrice, useLiveState } from "@/lib/live-prices";
import { getSignals } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href, percent } from "@/lib/ui/i18n";
import { wipeOutPrice } from "@/lib/ui/money";
import { motionAllowed } from "@/lib/ui/motion";
import { isOpen } from "@/lib/ui/signals";

type Words = HomeWords["board"];
type Panel = HomeCopy["platform"]["panels"][number];

/** One connected board. Every tile does something, and leans towards the cursor with the rest. */
export function Platform({ copy, words: w, board, patterns, locale }: { copy: HomeCopy["platform"]; words: Words; board: BoardCopy; patterns: PatternCard[]; locale: Locale }) {
  const desk = useRef<HTMLDivElement>(null);
  const lean = (e: PointerEvent) => {
    const el = desk.current;
    if (!el || e.pointerType !== "mouse" || !motionAllowed()) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--ry", `${(((e.clientX - b.left) / b.width - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - (e.clientY - b.top) / b.height) * 6).toFixed(2)}deg`);
  };
  const rest = () => {
    desk.current?.style.removeProperty("--rx");
    desk.current?.style.removeProperty("--ry");
  };
  const of = (id: string) => copy.panels.find((p) => p.id === id)!;
  return (
    <section id="inside" aria-labelledby="platform-title" className="relative z-10 bg-bg/85 py-20 md:py-28">
      <div className="shell">
        <div className="grid items-end gap-x-12 gap-y-4 lg:grid-cols-[1.6fr_1fr]">
          <h2 id="platform-title">{copy.title}</h2>
          <p className="lead">{w.sub}</p>
        </div>
        <div className="board-desk mt-12" onPointerMove={lean} onPointerLeave={rest}>
          <div ref={desk} className="board-top">
            <Tile area="signals" room="signals" panel={of("signals")} locale={locale}>
              <SignalTile board={board} none={w.noSignal} />
            </Tile>
            <Tile area="paper" room="signals" panel={{ id: "paper", title: w.paper.title, line: w.paper.line, detail: "", button: { label: w.paper.open, href: "/paper-trading?symbol=BTCUSDT" } }} locale={locale}>
              <PaperTile w={w.paper} locale={locale} />
            </Tile>
            <Tile area="patterns" room="patterns" panel={of("patterns")} locale={locale}>
              <PatternTile patterns={patterns} w={w} />
            </Tile>
            <Tile area="academy" room="academy" panel={of("academy")} locale={locale}>
              <LessonTile w={w} />
            </Tile>
            <Tile area="tools" room="academy" panel={of("tools")} locale={locale}>
              <DialTile w={w} />
            </Tile>
            <Tile area="pro" room="pro" panel={{ ...of("pro"), line: w.proLine }} locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Tile({ area, room, panel, locale, children }: { area: string; room: string; panel: Panel; locale: Locale; children?: ReactNode }) {
  return (
    <article className="board-tile" data-room={room} style={{ gridArea: area }}>
      <h3 className="text-[1.75rem]">{panel.title}</h3>
      <p className="mt-1">{panel.line}</p>
      {children && <div className="mt-5 flex-1">{children}</div>}
      <Link href={href(locale, panel.button.href)} className="link mt-auto inline-flex min-h-11 items-center self-start pt-3">
        {panel.button.label}
      </Link>
    </article>
  );
}

/** The newest signal that is not locked. Real ones come first; examples carry their label. */
function SignalTile({ board, none }: { board: BoardCopy; none: string }) {
  const [signal, setSignal] = useState<FullSignal | null | undefined>();
  useEffect(() => {
    let gone = false;
    getSignals({}).then(
      (r) => {
        const open = r.signals.filter((s): s is FullSignal => !s.locked && s.status !== "cancelled");
        if (!gone) setSignal(open.find(isOpen) ?? open[0] ?? null);
      },
      () => !gone && setSignal(null),
    );
    return () => {
      gone = true;
    };
  }, []);
  if (!signal) return <p className="min-h-72 text-muted">{signal === null ? none : board.words.loading}</p>;
  return (
    <>
      <SignalHead signal={signal} copy={board} />
      <div className="mb-5 mt-2">
        <StatusLine signal={signal} copy={board} />
      </div>
      <Ladder signal={signal} price={null} names={board.names} words={board.words} size="h-64" />
    </>
  );
}

const VIRTUAL = 1000;
/** One practice trade at the real price. Nothing is saved; the full screen does that. */
function PaperTile({ w, locale }: { w: Words["paper"]; locale: Locale }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "200px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const tick = useLivePrice(near ? "BTCUSDT" : null, true);
  const { status } = useLiveState();
  const [trade, setTrade] = useState<{ side: 1 | -1; price: number } | null>(null);
  const money = (n: number, digits = 2) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const change = trade && tick ? (tick.price / trade.price - 1) * trade.side : 0;
  return (
    <div ref={box} className="num">
      <p className="flex items-baseline justify-between gap-3">
        <strong className="text-xl">BTC</strong>
        <span className="display text-3xl">{tick ? money(tick.price) : "..."}</span>
      </p>
      <p className={`text-right text-base ${status === "live" && tick ? "text-up" : "text-muted"}`}>{tick ? (status === "live" ? w.live : w.last) : w.wait}</p>
      {trade ? (
        <div className="mt-4" role="group">
          <div aria-hidden className="relative h-6 bg-white/10">
            <span className="absolute inset-y-0 left-1/2 w-px bg-white/60" />
            <span className={`absolute inset-y-0 transition-all duration-300 ${change >= 0 ? "left-1/2 bg-up" : "right-1/2 bg-down"}`} style={{ width: `${Math.min(50, Math.abs(change) * 25_000)}%` }} />
          </div>
          <p className={`display mt-3 text-4xl ${change > 0 ? "text-up" : change < 0 ? "text-[var(--down-text)]" : ""}`}>
            {change > 0 ? "+" : change < 0 ? "−" : ""}
            {money(Math.abs(change * VIRTUAL))} USDT
          </p>
          <p className="text-base text-muted">
            {w.result}. {trade.side === 1 ? "Long" : "Short"}. {fill(w.in, { price: money(trade.price) })}
          </p>
          <button type="button" className="chip mt-3" onClick={() => setTrade(null)}>
            {w.again}
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <p>{w.start}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {([1, -1] as const).map((side) => (
              <button key={side} type="button" disabled={!tick} onClick={() => tick && setTrade({ side, price: tick.price })} className={`min-h-12 text-lg font-bold text-black disabled:opacity-50 ${side === 1 ? "bg-up" : "bg-down"}`} lang={locale === "en" ? undefined : "en"}>
                {side === 1 ? "▲ Long" : "▼ Short"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A pattern in three layers. The slider turns it. */
function PatternTile({ patterns, w }: { patterns: PatternCard[]; w: Words }) {
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(-28);
  const p = patterns[at];
  return (
    <>
      <div aria-hidden className="grid h-44 place-items-center" style={{ perspective: "700px" }}>
        <div className="relative h-32 w-4/5" style={{ transformStyle: "preserve-3d", transform: `rotateX(8deg) rotateY(${turn}deg)` }}>
          {[-14, 0, 14].map((z) => (
            <svg key={z} viewBox="0 0 160 90" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" style={{ transform: `translateZ(${z}px)`, opacity: z === 14 ? 1 : 0.4 }}>
              <path d={p.up} fill="var(--up)" />
              <path d={p.down} fill="var(--down)" />
              {z === 14 && <path d={p.lines} stroke="var(--gold)" strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke" />}
            </svg>
          ))}
        </div>
      </div>
      <p className="font-semibold" aria-live="polite">
        {p.name}
      </p>
      <label className="flex items-center gap-3 text-base">
        <span className="shrink-0">{w.turn}</span>
        <input type="range" min={-75} max={75} value={turn} onChange={(e) => setTurn(+e.target.value)} className="slider w-full" />
      </label>
      <button type="button" className="chip" onClick={() => setAt((at + 1) % patterns.length)}>
        {w.other}
      </button>
    </>
  );
}

/** Tick the task and the candle lights, as at the end of a real lesson. */
function LessonTile({ w }: { w: Words }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <MiniChart seed={8} className="h-24 w-full" />
      <label className={`mt-4 flex cursor-pointer items-start gap-3 p-3.5 transition-colors duration-500 ${done ? "bg-gold text-black" : "bg-white/[0.06]"}`}>
        <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-black" />
        <span className="font-semibold">{done ? w.taskDone : w.task}</span>
      </label>
    </>
  );
}

function DialTile({ w }: { w: Words }) {
  const [x, setX] = useState(5);
  const fall = 1 - (wipeOutPrice(100, x, "long") ?? 0) / 100;
  return (
    <>
      <label className="block font-semibold">
        <span className="flex items-baseline justify-between">
          {w.dial} <span className="display num text-4xl text-gold">{x}x</span>
        </span>
        <input type="range" min={2} max={50} value={x} onChange={(e) => setX(+e.target.value)} className="slider w-full" />
      </label>
      <div aria-hidden className="h-3 bg-white/10">
        <span className="block h-full bg-down transition-[width] duration-200" style={{ width: `${Math.max(2, fall * 100 * 1.9)}%` }} />
      </div>
      <p className="num mt-2" aria-live="polite">
        {fill(w.wipe, { move: percent(fall, 1) })}
      </p>
    </>
  );
}
