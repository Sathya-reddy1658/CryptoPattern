"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Candle, FullSignal } from "@/lib/contracts";
import { getCandles } from "@/lib/ui/api";
import { liftKind, stopFloor } from "@/lib/ui/lift";
import { useMotionAllowed } from "@/lib/ui/motion";
import { isOpen, priceText, windowFor } from "@/lib/ui/signals";
import { StateIcon, toneOf, type TowerCopy } from "./parts";
import { useSignalPrice } from "./use-price";

/** Where the story is: a moment, and the exact price if something happened there. "all" is the whole trade. */
export type Moment = "all" | { at: string; price: string | null };

interface Loaded {
  candles: Candle[];
  step: number;
}

/**
 * The chart and the lift on one price scale: each level line of the chart runs on as a floor of the shaft, and the lift
 * stands at the price of the last candle shown. Only opacity and transforms change while it moves.
 */
export function Stage({ signal: s, moment, copy }: { signal: FullSignal; moment: Moment; copy: TowerCopy }) {
  const { words, names } = copy.board;
  const [got, setGot] = useState<Loaded | "failed" | null>(null);
  const [byHand, setByHand] = useState<{ head: number; over: Moment } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const head = useRef<number | null>(null);
  const moving = useMotionAllowed();
  const open = isOpen(s);
  const livePrice = useSignalPrice(open ? s.symbol : null);

  useEffect(() => {
    let gone = false;
    const w = windowFor(s, Date.now());
    getCandles({ symbol: s.symbol, interval: w.interval, from: Math.floor(w.from), to: Math.ceil(w.to) }).then(
      (r) => !gone && setGot(r.candles.length > 3 ? { candles: r.candles, step: w.step } : "failed"),
      () => !gone && setGot((old) => old ?? "failed"),
    );
    return () => {
      gone = true;
    };
  }, [s]);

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

  const levels = useMemo(
    () => [
      { key: "stop", floor: -1, name: names.stop, value: s.stop, tone: "down" },
      { key: "entry", floor: 0, name: names.entry, value: s.entry, tone: "gold" },
      ...s.targets.map((value, i) => ({ key: `tp${i + 1}`, floor: i + 1, name: `TP${i + 1}`, value, tone: "up" })),
    ],
    [s, names],
  );
  const y = useMemo(() => {
    const all = [...levels.map((l) => Number(l.value)), ...candles.flatMap((c) => [c.high, c.low])];
    const [low, high] = [Math.min(...all), Math.max(...all)];
    const pad = (high - low) * 0.1 || 1;
    return (p: number) => Math.min(100, Math.max(0, ((high + pad - p) / (high - low + pad * 2)) * 100));
  }, [levels, candles]);
  const labels = useMemo(() => {
    const list = levels.map((l) => ({ ...l, at: y(Number(l.value)) })).sort((a, b) => a.at - b.at);
    for (let i = 1; i < list.length; i++) list[i].at = Math.max(list[i].at, list[i - 1].at + 8.5);
    const over = list[list.length - 1].at - 97;
    if (over > 0) for (let i = list.length - 1, top = 97; i >= 0 && list[i].at > top; i--, top -= 8.5) list[i].at = top;
    return list;
  }, [levels, y]);

  const start = candles.length ? spot(s.createdAt) : 0;
  const filled = s.filledAt && candles.length ? spot(s.filledAt) : Infinity;
  const width = candles.length ? 100 / candles.length : 0;
  const lastPriced = [...s.events].reverse().find((e) => e.price !== null)?.price ?? null;

  // Moving the slider by hand wins until the reader scrolls on to another part of the story.
  const hand = byHand && byHand.over === moment ? byHand.head : null;
  const story: Moment = moving ? moment : "all";
  const target = hand ?? (story === "all" || !candles.length ? last : spot(story.at));
  const exact = hand === null && story !== "all" ? story.price : null;

  const paint = useCallback(
    (h: number, settled: boolean) => {
      const el = root.current;
      if (!el || !candles.length) return;
      const now = Math.round(h);
      el.querySelectorAll<SVGGElement>("[data-c]").forEach((g, i) => {
        const o = i <= now ? "1" : "0.13";
        if (g.style.opacity !== o) g.style.opacity = o;
      });
      const past = s.events.filter((e) => e.kind !== "created" && spot(e.at) <= now);
      const ended = !open && s.closedAt !== null && spot(s.closedAt) <= now;
      const price = settled && exact ? Number(exact) : ended && lastPriced ? Number(lastPriced) : now >= last && open && livePrice !== null ? livePrice : candles[now].close;
      el.style.setProperty("--lift", String(y(price)));
      el.style.setProperty("--brake", String(y(Number([s.stop, s.entry, s.targets[0]][stopFloor(past) + 1]))));
      el.dataset.in = now >= filled ? "yes" : "no";
      el.dataset.low = String(price < Number(s.entry) === (s.direction === "long") && price !== Number(s.entry));
      el.querySelectorAll<HTMLElement>("[data-floor]").forEach((f) => (f.dataset.hit = String(past.some((e) => e.kind === f.dataset.floor))));
      const tag = el.querySelector("[data-price]");
      if (tag) tag.textContent = priceText(settled && exact ? exact : ended && lastPriced ? lastPriced : price);
      if (slider.current && document.activeElement !== slider.current) slider.current.value = String(now);
    },
    [candles, spot, s, open, y, last, exact, livePrice, lastPriced, filled],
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

  const kind = liftKind(s);
  const still = open && livePrice !== null ? livePrice : Number(lastPriced ?? s.entry);
  // Neither candles nor a price: the lift waits at the last floor in the record, and says that it does not know.
  const lost = open && livePrice === null && candles.length === 0;
  const alt = `${s.symbol} ${s.direction}. ${levels.map((l) => `${l.name} ${l.value}`).join(", ")}. ${s.events.map((e) => copy.board.events[e.kind]).join(", ")}.`;
  return (
    <div ref={root} className={`stage tone-${toneOf(s)}`} data-kind={kind} data-lost={lost || undefined} data-in={s.filledAt ? "yes" : "no"} style={{ "--lift": y(still), "--brake": y(Number(s.currentStop ?? s.stop)), "--entry": y(Number(s.entry)) } as CSSProperties}>
      <div role="img" aria-label={alt} className="stage-box">
        <div className="stage-chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
            <rect x={start * width} width={100 - start * width} y={Math.min(y(Number(s.entry)), y(Number(s.targets[2])))} height={Math.abs(y(Number(s.entry)) - y(Number(s.targets[2])))} fill="var(--up)" fillOpacity={0.09} />
            <rect x={start * width} width={100 - start * width} y={Math.min(y(Number(s.entry)), y(Number(s.stop)))} height={Math.abs(y(Number(s.entry)) - y(Number(s.stop)))} fill="var(--down)" fillOpacity={0.12} />
            {levels.map((l) => (
              <path key={l.key} d={`M${start * width} ${y(Number(l.value))}H100`} stroke={`var(--${l.tone})`} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            ))}
            {start > 0 && <path d={`M${start * width} 0V100`} stroke="var(--room-2)" strokeDasharray="4 5" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
            {candles.map((c, i) => {
              const ink = c.close >= c.open ? "var(--up)" : "var(--down)";
              const x = (i + 0.5) * width;
              const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
              return (
                <g key={c.openTime} data-c={i} fill={ink}>
                  <path d={`M${x} ${y(c.high)}V${y(c.low)}`} stroke={ink} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                  <rect x={x - width * 0.34} width={width * 0.68} y={top} height={Math.max(0.5, bottom - top)} />
                </g>
              );
            })}
          </svg>
          {candles.length > 0 && start > 0 && (
            <span className={`chart-word top-1 text-room-2 ${start * width > 60 ? "-translate-x-full pr-2" : "pl-2"}`} style={{ left: `${start * width}%` }}>
              {words.posted}
            </span>
          )}
          <span aria-hidden data-price hidden={lost} className="stage-price num">
            {priceText(still)}
          </span>
          {candles.length === 0 && (
            <p role="status" className="absolute inset-x-4 top-1/3 text-center text-muted">
              {got === "failed" ? words.noChart : copy.lift.chartWait}
            </p>
          )}
        </div>
        <div aria-hidden className="stage-shaft">
          <span className="stage-back" />
          {levels.map((l) => (
            <span key={l.key} className={`stage-floor tone-${l.tone}`} style={{ "--y": y(Number(l.value)) } as CSSProperties} />
          ))}
          <span className="stage-brake" />
          <span className="stage-cable" />
          <span className="stage-car">
            <span className="stage-car-top" />
            <span className="stage-car-side" />
            <span className="stage-car-front">
              {lost ? <span className="display text-3xl">?</span> : <StateIcon kind={kind} className="size-6" />}
            </span>
          </span>
        </div>
        <div aria-hidden className="stage-names num">
          {labels.map((l) => (
            <span key={l.key} data-floor={l.key === "stop" ? "stopped" : l.key} data-hit={s.events.some((e) => e.kind === (l.key === "stop" ? "stopped" : l.key))} className={`tone-${l.tone}`} style={{ "--y": l.at } as CSSProperties}>
              <b>{l.name}</b> {priceText(l.value)}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-2 flex min-h-11 items-center gap-4">
        {s.example ? <span className="tag tag-example">{copy.board.example}</span> : <span className="tag tag-plain max-sm:hidden">{words.real}</span>}
        <input
          ref={slider}
          type="range"
          min={0}
          max={Math.max(1, last)}
          defaultValue={Math.max(1, last)}
          key={last}
          disabled={last < 1}
          aria-label={copy.lift.drag}

          onChange={(e) => setByHand({ head: Number(e.target.value), over: moment })}
          className="slider min-w-0 flex-1"
        />
        <span className="shrink-0 text-base text-muted max-md:hidden">{copy.lift.drag}</span>
      </div>
    </div>
  );
}
