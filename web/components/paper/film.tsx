"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Candle, PaperTrade } from "@/lib/contracts";
import { FILM_STEPS, filmOf, filmRange, shapeOfResult, shapeOfTrade, tradeAfter } from "@/lib/paper/shape";
import { ChartView, type ChartControls, type Handle } from "./chart";
import type { ChartShape } from "./draw";
import { Verdict } from "./desk";
import { coinOf } from "./format";
import { usePaperHost } from "./host";
import { marksOf } from "./lines";
import { Icon } from "./parts";
import type { PaperWords } from "./words";

const PLAIN = { ema: false, bands: false, rsi: false, volume: false };
const LASTS = 3_600;
const HOLDS = 450;

/** A finished trade, played again in a few seconds: where it opened, where the stop stood, where it ended. */
export function TradeFilm({ trade, unit, onClose, words: w, children }: { trade: PaperTrade; unit: number; onClose: () => void; words: PaperWords; children?: React.ReactNode }) {
  const { candles: load, replay } = usePaperHost();
  const least = replay ? "1m" : "1s";
  const [found, setFound] = useState<Candle[] | "failed" | null>(null);
  const [turn, setTurn] = useState(0);
  /** Fills that have happened so far in the film. */
  const [count, setCount] = useState(1);
  const chart = useRef<ChartControls>(null);
  const box = useRef<HTMLElement>(null);
  const film = useMemo(() => filmOf(trade, least), [trade, least]);
  const candles = Array.isArray(found) ? found : null;

  useEffect(() => {
    if (!film) return;
    let here = true;
    load(trade.symbol, film.step, film.from, film.to)
      .then((list) => here && setFound(list.length > 1 ? list : "failed"))
      .catch(() => here && setFound("failed"));
    return () => {
      here = false;
    };
  }, [film, load, trade.symbol]);

  const size = film ? FILM_STEPS[film.step] : 1;
  const levels = useMemo(() => [trade.entry, trade.firstStop, trade.fills.at(-1)?.price, ...trade.targets.map((t) => t.price)].filter((p) => p != null).map(Number), [trade]);
  const scale = useMemo(() => (candles ? filmRange(candles, levels) : undefined), [candles, levels]);

  useEffect(() => {
    if (!candles || !film) return;
    const opened = Math.max(1, candles.findLastIndex((c) => c.openTime <= Date.parse(trade.fills[0].at)) + 1);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = performance.now();
    let frame = 0;
    let drawn = 0;
    const play = (now: number) => {
      const part = still ? 1 : Math.min(1, Math.max(0, (now - from - HOLDS) / LASTS));
      const upTo = opened + Math.floor(part * (candles.length - opened));
      if (upTo !== drawn || part === 1) {
        drawn = upTo;
        chart.current?.show(candles.slice(0, upTo));
        const until = (candles[upTo - 1]?.openTime ?? 0) + size;
        setCount(part === 1 ? trade.fills.length : Math.max(1, Math.min(trade.fills.length - 1, trade.fills.filter((f) => Date.parse(f.at) < until).length)));
      }
      if (part < 1) frame = requestAnimationFrame(play);
    };
    frame = requestAnimationFrame(play);
    return () => cancelAnimationFrame(frame);
  }, [candles, film, trade, size, turn]);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);

  const done = count === trade.fills.length;
  const last = trade.fills.at(-1)!;
  const now = useMemo(() => tradeAfter(trade, count), [trade, count]);
  const handles = useMemo<Handle[]>(() => {
    const list: Handle[] = [{ id: "entry", price: Number(trade.entry), tone: "gold", label: w.entry, text: w.entry }];
    if (trade.firstStop && !(done && last.kind === "stop")) list.push({ id: "stop", price: Number(trade.firstStop), tone: "down", dashed: true, label: w.film.firstStop, text: w.film.firstStop });
    if (!done) now.targets.forEach((t, i) => t.hitAt === null && list.push({ id: `t${i}`, price: Number(t.price), tone: "up", dashed: true, label: w.target1, text: w.target1 }));
    if (done) list.push({ id: "out", price: Number(last.price), tone: "plain", label: w.film.out, text: w.film.out });
    return list;
  }, [trade, now, done, last, w]);
  const shape = useMemo<ChartShape | null>(() => {
    // At the end only what was really made or lost is left.
    const s = done ? shapeOfResult(trade) : shapeOfTrade(now);
    if (!s) return null;
    return { ...s, running: true, over: done, unit };
  }, [trade, now, done, unit]);
  const marks = useMemo(() => marksOf([now]), [now]);
  const close = useCallback(() => {
    // The live chart lies right behind the film, so the keyboard goes on there.
    box.current?.closest(".paper-stage")?.querySelector<HTMLElement>(".paper-chart")?.focus({ preventScroll: true });
    onClose();
  }, [onClose]);

  return (
    <section ref={box} tabIndex={-1} aria-label={w.film.title} className="paper-film" onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), close())}>
      <header className="paper-film-top">
        <b>
          {w.film.title}: {coinOf(trade.symbol)} {trade.side === "long" ? w.long : w.short}
        </b>
        <button type="button" aria-label={w.film.close} title={w.film.close} className="paper-tool ml-auto" onClick={close}>
          <Icon name="close" className="size-4" />
        </button>
      </header>
      <div className="paper-film-stage">
        <ChartView
          ref={chart}
          symbol={trade.symbol}
          coin={coinOf(trade.symbol)}
          interval="1m"
          step={size}
          scale={scale}
          span={candles ? candles.length + 8 : undefined}
          studies={PLAIN}
          handles={candles ? handles : NONE}
          marks={marks}
          shape={candles ? shape : null}
          words={w}
          live
          empty={found === "failed" ? w.film.failed : candles ? null : w.film.loading}
        />
      </div>
      <footer className="paper-film-end">
        <div role="status">{(done || found === "failed") && <Verdict t={trade} words={w} />}</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="paper-accent" onClick={close}>
            {replay ? w.film.close : w.tryAnother}
          </button>
          {children}
          <button type="button" disabled={!candles} className="paper-quiet" onClick={() => setTurn((n) => n + 1)}>
            {w.film.watch}
          </button>
        </div>
      </footer>
    </section>
  );
}
const NONE: Handle[] = [];
