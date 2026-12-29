"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Bars, scale } from "@/components/scenes/bars";
import { ChartKey } from "@/components/scenes/terms";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal, Locale, SignalEventKind } from "@/lib/contracts";
import { getCandles } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { useMotionAllowed } from "@/lib/ui/motion";
import { priceText, signedPercent, when, windowFor } from "@/lib/ui/signals";
import { makeRun, partsOf, stateAt, type Run } from "./replay";

const own = {
  en: {
    play: "Play",
    stop: "Pause",
    again: "Play again",
    drag: "Drag through the trade",
    wait: "Not in the trade yet",
    running: "Result so far, after fees",
    final: "Final result, after fees",
    none: "Never entered. Nothing made, nothing lost.",
    size: "See how it closed, part by part",
    open: "still open",
    older: "Older trade",
    newer: "Newer trade",
    parts: ["Not in yet", "Running"],
  },
  hinglish: {
    play: "Chalao",
    stop: "Roko",
    again: "Phir chalao",
    drag: "Trade ko aage peeche kheencho",
    wait: "Abhi entry nahi hui",
    running: "Ab tak ka result, fees ke baad",
    final: "Aakhri result, fees ke baad",
    none: "Entry hui hi nahi. Na kuch bana, na gaya.",
    size: "Dekho, kaunsa hissa kahan band hua",
    open: "abhi khula",
    older: "Purana trade",
    newer: "Naya trade",
    parts: ["Entry baaki", "Chal raha"],
  },
};
/** How long one trade plays, in seconds. */
const LONG = 8;
const short: Partial<Record<SignalEventKind, string>> = { tp1: "TP1", tp2: "TP2", tp3: "TP3" };
type Loaded = { id: string; run: Run } | { id: string; run: null } | null;

const tone = (v: number | null) => (v === null || v === 0 ? "text-muted" : v < 0 ? "text-[var(--down-text)]" : "text-up");

/** One trade on the whole stage: the candles arrive, parts of it close, and its block grows as it goes. */
export function Player({ signal, tallest, board, locale, onStep }: { signal: FullSignal; tallest: number; board: BoardCopy; locale: Locale; onStep: { older: (() => void) | null; newer: (() => void) | null } }) {
  const t = own[locale];
  const root = useRef<HTMLDivElement>(null);
  const moving = useMotionAllowed();
  const [got, setGot] = useState<Loaded>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let gone = false;
    const w = windowFor(signal, Date.now());
    // Less of what came before than on the signal page: here the trade itself is the story.
    getCandles({ symbol: signal.symbol, interval: w.interval, from: Math.floor(w.from + w.step * 10), to: Math.ceil(w.to) }).then(
      (r) => {
        if (gone) return;
        const run = r.candles.length > 3 ? makeRun(signal, r.candles, w.step) : null;
        setGot({ id: signal.id, run });
        setAt(run && moving ? 0 : 1);
      },
      () => !gone && setGot({ id: signal.id, run: null }),
    );
    return () => {
      gone = true;
    };
  }, [signal, moving]);
  const run = got?.id === signal.id ? got.run : null;
  const loading = got?.id !== signal.id;

  // It starts by itself, once, when the trade is on the screen.
  useEffect(() => {
    const el = root.current;
    if (!el || !run || !moving) return;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        setPlaying(true);
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [run, moving]);

  const total = run?.bars.length ?? 1;
  // The part before the signal is already there. Playing starts a little before it was posted.
  const begin = run ? Math.max(1, run.start - 4) : 0;
  const head = begin + (total - begin) * at;
  useEffect(() => {
    if (!playing || !run) return;
    let frame = 0;
    let before = 0;
    const step = (time: number) => {
      const dt = before ? Math.min(0.06, (time - before) / 1000) : 0;
      before = time;
      setAt((v) => {
        const here = begin + (total - begin) * v;
        // It slows down where something happens.
        const close = run.moments.some((m) => m.kind !== "created" && here - m.head < 0.9 && m.head - here < 0.5);
        return Math.min(1, v + (dt / LONG) * (close ? 0.3 : 1.25));
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, run, begin, total]);
  const ended = at >= 1;
  const live = playing && !ended;

  const now = run ? stateAt(signal, run, head) : null;
  const long = signal.direction === "long";
  const entry = Number(signal.fillPrice ?? signal.entry);
  const y = useMemo(() => {
    const all = [Number(signal.stop), entry, ...signal.targets.map(Number), ...(run?.bars.flatMap((b) => [b.high, b.low]) ?? [])];
    return scale(Math.min(...all), Math.max(...all), 0.06);
  }, [signal, run, entry]);
  const result = now ? now.result : signal.resultAfterFees;
  const done = now?.done ?? true;
  const levels = [
    { key: "stop", name: board.names.stop, price: Number(signal.stop), text: signal.stop, ink: "var(--down-text)" },
    { key: "entry", name: board.names.entry, price: Number(signal.entry), text: signal.entry, ink: "var(--gold)" },
    ...signal.targets.map((p, i) => ({ key: `tp${i + 1}`, name: `TP${i + 1}`, price: Number(p), text: p, ink: "var(--up)" })),
  ].sort((a, b) => b.price - a.price);
  const spots = levels.map((l) => y(l.price));
  for (let i = 1; i < spots.length; i++) spots[i] = Math.max(spots[i], spots[i - 1] + 7);
  const slot = 100 / total;
  const posted = run && head >= run.start;
  const pieces = [0.5, 0.25, 0.25];
  // Parts close in order. One event can close several of them.
  const parts = pieces.map((share, i) => {
    const before = pieces.slice(0, i).reduce((a, b) => a + b, 0);
    let sum = 0;
    for (const c of now ? now.closed : partsOf(signal)) {
      if (before >= sum - 1e-6 && before < sum + c.share - 1e-6) return { ...c, share };
      sum += c.share;
    }
    return { share, move: null, kind: null };
  });
  const grow = result === null ? 0 : Math.max(-1, Math.min(1, result / tallest));

  return (
    <div ref={root} className="player" data-tone={result === null ? undefined : result < 0 ? "down" : "up"}>
      <div className="player-side">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SignalHead signal={signal} copy={board} />
        </div>
        <div className="player-score">
          <div aria-hidden className="player-gauge">
            <span className="player-water" />
            <span className="player-block" style={{ "--grow": Math.abs(grow), rotate: grow < 0 ? "180deg" : undefined, background: grow < 0 ? "var(--down)" : "var(--up)" } as CSSProperties} />
          </div>
          <div className="min-w-0">
            <p className={`display num text-[clamp(2.4rem,1.9rem+1.4vw,3.3rem)] ${tone(result)}`}>{result === null ? "–" : signedPercent(result)}</p>
            <p className="mt-1 text-muted">{signal.resultAfterFees === null && done ? t.none : result === null ? t.wait : done ? t.final : t.running}</p>
          </div>
        </div>
        {signal.resultAfterFees !== null && (
          <details className="more">
            <summary>{t.size}</summary>
            <ul className="player-parts num">
              {parts.map((p, i) => (
                <li key={i} style={{ flexGrow: p.share }} data-state={p.move === null ? (now && now.open > 0 ? "open" : "idle") : p.move < 0 ? "down" : "up"}>
                  <b>{p.share * 100}%</b>
                  <span>{p.move === null ? (now && now.open > 0 ? t.parts[1] : t.parts[0]) : `${short[p.kind!] ?? ""} ${signedPercent(p.move, 1)}`.trim()}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        <div aria-live="polite" className="min-h-14">
          {done ? <StatusLine signal={signal} copy={board} /> : now?.last && <p className="text-lg font-semibold">{board.events[now.last.kind]}</p>}
        </div>
      </div>

      <div className="min-w-0">
        {run ? (
          <>
            <div
              role="img"
              aria-label={`${signal.symbol} ${signal.direction}. ${board.names.entry} ${signal.entry}, ${board.names.stop} ${signal.stop}, TP ${signal.targets.join(", ")}. ${signal.events.map((e) => board.events[e.kind]).join(", ")}.`}
              className="player-chart"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
                {posted && (
                  <>
                    <rect x={run.start * slot} width={100 - run.start * slot} y={Math.min(y(entry), y(Number(signal.targets[2])))} height={Math.abs(y(entry) - y(Number(signal.targets[2])))} fill="var(--up)" fillOpacity={0.09} />
                    <rect x={run.start * slot} width={100 - run.start * slot} y={Math.min(y(entry), y(now!.stop))} height={Math.abs(y(entry) - y(now!.stop))} fill="var(--down)" fillOpacity={0.16} />
                    {levels.map((l) => (
                      <path key={l.key} d={`M${run.start * slot} ${y(l.price)}H100`} stroke={l.ink} strokeWidth={1.5} strokeOpacity={l.key === "stop" && now!.stop !== l.price ? 0.35 : 0.9} vectorEffect="non-scaling-stroke" />
                    ))}
                    {/* The stop, where it has been moved to. */}
                    {!done && now!.stop !== Number(signal.stop) && <path d={`M${head * slot} ${y(now!.stop)}H100`} stroke="var(--down)" strokeWidth={4} vectorEffect="non-scaling-stroke" />}
                  </>
                )}
                <Bars bars={run.bars} head={head} slot={slot} y={y} />
              </svg>
              {run.moments
                .filter((m) => m.price !== null && m.head <= head)
                .map((m) => (
                  <span key={`${m.kind}${m.head}`} aria-hidden className="player-mark" data-bad={m.kind === "stopped" || undefined} style={{ left: `${m.head * slot}%`, top: `${y(m.price!)}%` }} />
                ))}
              {!done && <span aria-hidden className="player-dot" style={{ left: `${head * slot}%`, top: `${y(now!.price)}%` }} />}
              <span className={`tag tag-example player-tag ${long ? "top-2" : "bottom-2"}`}>{signal.example ? board.example : board.words.real}</span>
            </div>
            <ul aria-hidden className="player-levels num" data-on={posted || undefined}>
              {levels.map((l, i) => (
                <li key={l.key} style={{ top: `${spots[i]}%`, color: l.ink }}>
                  <span>{l.name}</span> {priceText(l.text)}
                </li>
              ))}
            </ul>
            <div className="mb-4 mt-4">
              <ChartKey side={signal.direction} locale={locale} />
            </div>
            <div className="player-bar">
              <button
                type="button"
                className="btn btn-line"
                onClick={() => {
                  if (ended) setAt(0);
                  setPlaying(!live);
                }}
              >
                {live ? t.stop : ended ? t.again : t.play}
              </button>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(at * 1000)}
                aria-label={t.drag}
                aria-valuetext={result === null ? t.wait : signedPercent(result)}
                className="slider min-w-0 flex-1"
                onChange={(e) => {
                  setPlaying(false);
                  setAt(Number(e.target.value) / 1000);
                }}
              />
            </div>
          </>
        ) : (
          <p role="status" className="player-chart grid place-items-center px-6 text-center text-muted">
            {loading ? board.words.loadingChart : board.words.noChart}
          </p>
        )}
        <ol className="player-log num">
          {signal.events
            .filter((e) => e.kind !== "note")
            .map((e) => {
              const m = run?.moments.find((x) => x.kind === e.kind);
              return (
                <li key={e.sequence}>
                  <button
                    type="button"
                    disabled={!m}
                    data-past={!m || m.head <= head || undefined}
                    onClick={() => {
                      setPlaying(false);
                      if (m) setAt(Math.min(1, Math.max(0, (m.head + 0.001 - begin) / (total - begin))));
                    }}
                  >
                    <b>{board.events[e.kind]}</b>
                    <span>
                      {e.price && `${priceText(e.price)}, `}
                      {when(e.at)}
                    </span>
                  </button>
                </li>
              );
            })}
        </ol>
      </div>

      <div className="player-foot">
        <p className="max-w-[60ch]">{signal.reason}</p>
        <Link href={href(locale, `/signals/${signal.id}`)} className="link inline-flex min-h-11 items-center">
          {board.words.full}
        </Link>
        <span className="flex gap-2">
          <button type="button" className="btn btn-line" disabled={!onStep.older} onClick={onStep.older ?? undefined}>
            <span aria-hidden>←</span> {t.older}
          </button>
          <button type="button" className="btn btn-line" disabled={!onStep.newer} onClick={onStep.newer ?? undefined}>
            {t.newer} <span aria-hidden>→</span>
          </button>
        </span>
      </div>
    </div>
  );
}
