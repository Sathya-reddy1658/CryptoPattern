"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Candle, FullSignal } from "@/lib/contracts";
import { getCandles } from "@/lib/ui/api";
import { useMotionAllowed } from "@/lib/ui/motion";
import { isBehind, lastPriced, levelsOf, levelsText, stopAfter, whatIf } from "@/lib/ui/plan";
import { isOpen, priceText, windowFor } from "@/lib/ui/signals";
import { likeEntry, type SceneCopy } from "./parts";
import { useSignalPrice } from "./use-price";

/** Where the story is: a moment, and the exact price if something happened there. "all" is the whole trade. */
export type Moment = "all" | { at: string; price: string | null };

interface Loaded {
  candles: Candle[];
  step: number;
}

/** The part of the height that prices use, in percent. The rest is room for words and light. */
const TOP = 12;
const SPAN = 74;
/** The least distance between two labels, in percent of the height. */
const GAP = 13;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * One signal as a place: the real price scale from bottom to top, red light behind the stop, green light behind the
 * targets, and the price as one glowing candle between them. Higher is always a higher price, so for a short trade the red
 * is above. Only opacity and transforms change while it moves. `made` is a drawn example: its own candles, no live price.
 */
export function Scene({ signal: s, moment = "all", tryAt = null, onTry, timeline = false, made, copy }: { signal: FullSignal; moment?: Moment; tryAt?: number | null; onTry?: (price: number | null) => void; timeline?: boolean; made?: Candle[]; copy: SceneCopy }) {
  const w = copy.scene;
  const [got, setGot] = useState<Loaded | "failed" | null>(made ? { candles: made, step: 1 } : null);
  const [byHand, setByHand] = useState<{ head: number; over: Moment } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<number | null>(null);
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);
  const moving = useMotionAllowed();
  const open = isOpen(s);
  const market = useSignalPrice(open && !made ? s.symbol : null);
  const livePrice = made ? made[made.length - 1].close : market;
  const long = s.direction === "long";

  useEffect(() => {
    if (made) return;
    let gone = false;
    const t = windowFor(s, Date.now());
    getCandles({ symbol: s.symbol, interval: t.interval, from: Math.floor(t.from), to: Math.ceil(t.to) }).then(
      (r) => !gone && setGot(r.candles.length > 3 ? { candles: r.candles, step: t.step } : "failed"),
      () => !gone && setGot((old) => old ?? "failed"),
    );
    return () => {
      gone = true;
    };
  }, [s, made]);
  useEffect(() => () => clearTimeout(letGo.current), []);

  const candles = useMemo(() => (got && got !== "failed" ? got.candles : []), [got]);
  const step = got && got !== "failed" ? got.step : 0;
  const last = candles.length - 1;
  const spot = useCallback(
    (iso: string) => {
      const i = candles.findIndex((c) => c.openTime + step > Date.parse(iso));
      return i === -1 ? last : i;
    },
    [candles, step, last],
  );

  const levels = useMemo(() => levelsOf(s, w), [s, w]);
  const scale = useMemo(() => {
    const all = [...levels.map((l) => Number(l.value)), ...candles.flatMap((c) => [c.high, c.low])];
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return { y: (p: number) => clamp(TOP + ((high - p) / (high - low)) * SPAN, 3, 96), price: (at: number) => high - ((at - TOP) / SPAN) * (high - low) };
  }, [levels, candles]);
  const y = scale.y;
  const labels = useMemo(() => {
    const list = levels.map((l) => ({ ...l, at: y(Number(l.value)) })).sort((a, b) => a.at - b.at);
    for (let i = 1; i < list.length; i++) list[i].at = Math.max(list[i].at, list[i - 1].at + GAP);
    for (let i = list.length - 1, floor = 92; i >= 0 && list[i].at > floor; i--, floor -= GAP) list[i].at = floor;
    return list;
  }, [levels, y]);

  const start = candles.length ? spot(s.createdAt) : 0;
  const filled = s.filledAt && candles.length ? spot(s.filledAt) : Infinity;
  const proven = lastPriced(s);

  // Moving the time by hand wins until the reader scrolls on to another part of the story.
  const hand = byHand && byHand.over === moment ? byHand.head : null;
  const story: Moment = moving ? moment : "all";
  const target = hand ?? (story === "all" || !candles.length ? last : spot(story.at));
  const exact = hand === null && story !== "all" ? story.price : null;

  /** What had happened by the candle `i`. At a moment of the story the clock decides: one candle can hold the post and the entry. */
  const clock = hand === null && story !== "all" ? Date.parse(story.at) : null;
  const doneBy = useCallback((i: number, settled = true) => s.events.filter((e) => e.kind !== "created" && spot(e.at) <= i && (clock === null || !settled || Date.parse(e.at) <= clock)), [s, spot, clock]);

  const paint = useCallback(
    (h: number, settled: boolean) => {
      const el = root.current;
      if (!el || !candles.length) return;
      const now = Math.round(h);
      el.querySelectorAll<SVGGElement>("[data-c]").forEach((g, i) => {
        const o = i <= now ? "1" : "0.1";
        if (g.style.opacity !== o) g.style.opacity = o;
      });
      const past = doneBy(now, settled);
      const over = !open && s.closedAt !== null && spot(s.closedAt) <= now;
      const price = settled && exact ? Number(exact) : over && proven ? Number(proven) : now >= last && open && livePrice !== null ? livePrice : candles[now].close;
      el.style.setProperty("--now", String(y(price)));
      el.style.setProperty("--x", String(((h + 0.5) / candles.length) * 100));
      el.style.setProperty("--sea", String(y(Number(stopAfter(s, past)))));
      el.dataset.in = now >= filled ? "yes" : "no";
      el.dataset.behind = String(isBehind(s, price));
      el.querySelectorAll<HTMLElement>("[data-level]").forEach((f) => (f.dataset.hit = String(past.some((e) => e.kind === f.dataset.level))));
      const tag = el.querySelector("[data-price]");
      if (tag) tag.textContent = priceText(settled && exact ? exact : over && proven ? proven : likeEntry(s, price));
    },
    [candles, spot, s, open, y, last, exact, livePrice, proven, filled, doneBy],
  );

  useEffect(() => {
    if (last < 0) return;
    const from = head.current ?? last;
    if (hand !== null || !moving || from === target) {
      head.current = target;
      return paint(target, true);
    }
    let frame = 0;
    const began = performance.now();
    const ms = Math.min(1100, 260 + Math.abs(target - from) * 28);
    const run = (now: number) => {
      const t = Math.min(1, (now - began) / ms);
      head.current = from + (target - from) * (1 - (1 - t) ** 3);
      paint(head.current, t === 1);
      if (t < 1) frame = requestAnimationFrame(run);
      else head.current = target;
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [target, hand, moving, last, paint]);

  const known = open ? livePrice : proven === null ? null : Number(proven);
  const lost = open && livePrice === null && candles.length === 0;
  const still = known ?? Number(proven ?? s.entry);
  const trying = tryAt !== null;
  const past = target < last;
  // Where the stop stands at the moment shown, not where it stands today.
  const stopHere = past && candles.length ? stopAfter(s, doneBy(target)) : (s.currentStop ?? s.stop);
  // By distance and not by text: the stop can stand at the price that was really paid, a hair beside the entry.
  const gap = (l: { value: string }) => Math.abs(Number(l.value) - Number(stopHere));
  const stopLevel = levels.reduce((a, l) => (gap(l) < gap(a) ? l : a)).key;
  const guess = trying ? whatIf(s, tryAt, livePrice, w) : null;

  // The price under the finger. Near a level it clicks into place, so a thumb can hit it exactly.
  const put = (at: number) => {
    clearTimeout(letGo.current);
    const near = levels.find((l) => Math.abs(y(Number(l.value)) - at) < 1.4);
    onTry?.(near ? Number(near.value) : scale.price(clamp(at, 4, 95)));
  };
  const back = (ms: number) => {
    clearTimeout(letGo.current);
    letGo.current = setTimeout(() => onTry?.(null), ms);
  };
  const drag = (e: PointerEvent<HTMLElement>) => {
    const box = root.current!.getBoundingClientRect();
    put(((e.clientY - box.top) / box.height) * 100);
  };
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    const at = y(tryAt ?? still);
    const stops = levels.map((l) => y(Number(l.value))).sort((a, b) => a - b);
    const next = { ArrowUp: at - 1.5, ArrowRight: at - 1.5, ArrowDown: at + 1.5, ArrowLeft: at + 1.5, PageUp: stops.findLast((v) => v < at - 0.5) ?? 4, PageDown: stops.find((v) => v > at + 0.5) ?? 95 }[e.key];
    if (e.key === "Escape") return onTry?.(null);
    if (next === undefined) return;
    e.preventDefault();
    // Past the reach of the magnet, or the arrow keys would never leave a level.
    put(next);
  };

  const digits = Math.max(...levels.map((l) => l.value.split(".")[1]?.length ?? 0));
  const shownPrice = priceText(likeEntry(s, tryAt ?? still));
  const canDrag = Boolean(onTry) && open;
  const candle = (
    <>
      <span aria-hidden className="sg-candle">
        <i />
        <i />
      </span>
      <span className="sg-tag num">
        <small>{trying ? "" : past ? w.then : open ? (livePrice === null && !lost ? w.last : w.now) : s.filledAt ? w.endedAt : w.then}</small>
        <b {...(trying ? {} : { "data-price": true })} hidden={lost && !trying}>
          {lost && !trying ? "" : shownPrice}
        </b>
        {lost && !trying && <b>?</b>}
      </span>
    </>
  );
  const style = { "--now": y(still), "--x": 100, "--sea": y(Number(s.currentStop ?? s.stop)), "--try": trying ? y(tryAt) : undefined, "--win": y(Number(s.targets[0])) } as CSSProperties;
  return (
    <div ref={root} className="sg-scene" data-side={long ? "long" : "short"} data-kind={open ? "open" : s.filledAt ? "over" : "never"} data-in={s.filledAt ? "yes" : "no"} data-behind={!lost && isBehind(s, still)} data-lost={(lost && !trying) || undefined} data-try={guess?.side} style={style}>
      <span aria-hidden className="sg-sky" />
      <span aria-hidden className="sg-sea" />
      <span aria-hidden className="sg-flood" />
      {levels.map((l) => (
        <span key={l.key} aria-hidden className={`sg-line tone-${l.tone}`} style={{ "--y": y(Number(l.value)), "--i": l.step } as CSSProperties} />
      ))}
      <div className="sg-plot">
        <Candles candles={candles} start={made ? 0 : start} y={y} alt={`${s.symbol || copy.board.example}. ${levelsText(s, w)}`} />
        {candles.length === 0 && (
          <p role="status" className="sg-wait">
            {got === "failed" ? copy.board.words.noChart : w.chartWait}
          </p>
        )}
        {canDrag ? (
          <div
            role="slider"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={w.dragLong}
            aria-valuemin={Number(scale.price(95).toFixed(digits))}
            aria-valuemax={Number(scale.price(4).toFixed(digits))}
            aria-valuenow={tryAt ?? still}
            aria-valuetext={guess ? `${shownPrice}. ${guess.text}` : lost ? w.where.noPrice : shownPrice}
            className="sg-now sg-grab"
            onKeyDown={keys}
            onBlur={() => onTry?.(null)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag(e);
            }}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && drag(e)}
            onPointerUp={() => back(2600)}
            onPointerCancel={() => back(0)}
          >
            {candle}
            <span aria-hidden className="sg-hint">
              <svg viewBox="0 0 12 28" fill="currentColor">
                <path d="M6 0 12 8H0zM6 28 0 20H12z" />
              </svg>
              {w.drag}
            </span>
          </div>
        ) : (
          <div className="sg-now">{candle}</div>
        )}
      </div>
      <ul className="sg-labels num">
        {labels.map((l) => (
          <li key={l.key} data-level={l.key === "stop" ? "stopped" : l.key} data-hit={s.events.some((e) => e.kind === (l.key === "stop" ? "stopped" : l.key))} className={`tone-${l.tone}`} style={{ "--y": l.at, "--i": l.step } as CSSProperties}>
            <b>{stopLevel === "stop" ? l.say : l.key === "stop" ? w.firstStop : l.key === stopLevel ? w.stopMoved : l.say}</b>
            <small>
              {l.term} <span>{priceText(l.value)}</span>
            </small>
          </li>
        ))}
      </ul>
      {timeline && last > 0 && (
        <label className="sg-time">
          <span>{w.timeline}</span>
          <input type="range" min={0} max={last} value={hand ?? target} onChange={(e) => setByHand({ head: Number(e.target.value), over: moment })} className="slider" />
        </label>
      )}
    </div>
  );
}

const Candles = memo(function Candles({ candles, start, y, alt }: { candles: Candle[]; start: number; y: (p: number) => number; alt: string }) {
  const width = candles.length ? 100 / candles.length : 0;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={alt} className="sg-candles">
      {start > 0 && <path className="sg-posted" d={`M${start * width} 6V94`} stroke="var(--room-2)" strokeDasharray="4 6" strokeWidth={1.5} strokeOpacity={0.55} vectorEffect="non-scaling-stroke" />}
      {candles.map((c, i) => {
        const ink = c.close >= c.open ? "var(--up)" : "var(--down)";
        const x = (i + 0.5) * width;
        const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
        return (
          <g key={c.openTime} data-c={i} fill={ink}>
            <path d={`M${x} ${y(c.high)}V${y(c.low)}`} stroke={ink} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            <rect x={x - width * 0.36} width={width * 0.72} y={top} height={Math.max(0.4, bottom - top)} />
          </g>
        );
      })}
    </svg>
  );
});
