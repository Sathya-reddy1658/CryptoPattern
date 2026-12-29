"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createLiveClient, type LiveState } from "./client";
import { binanceFirstPrices, FEEDS } from "./feeds";
import { createSeries, type SeriesState } from "./series";
import type { LiveInterval, Topic } from "./types";

export type { LiveState, LiveStatus } from "./client";
export type { LiveInterval, SeriesState };

/**
 * Live prices for any part of the site:
 *   const price = useLivePrice("BTCUSDT");   // follows the coin while the component is on screen
 *   const { status } = useLiveState();       // show it: a price is only live when this says "live"
 */
export const live = createLiveClient(FEEDS);
export const LIVE_PRICES_ON = FEEDS.length > 0;

const OFF: LiveState = { status: "off", feed: null, backup: false, lastAt: null };
export const useLiveState = () => useSyncExternalStore(live.subscribe, live.state, () => OFF);

export interface LivePrice {
  price: number;
  /** Fraction over 24 hours. Null until the exchange has sent it. */
  change24h: number | null;
  /** Exchange clock, Unix milliseconds. */
  at: number;
  feed: string;
}

const prices = new Map<string, LivePrice>();
const waiting = new Map<string, Set<() => void>>();
const dirty = new Set<string>();
let frame = 0;

/** At most one update per frame, however many trades arrive. */
function paint() {
  frame = 0;
  const list = [...dirty];
  dirty.clear();
  for (const symbol of list) waiting.get(symbol)?.forEach((fn) => fn());
}

function save(symbol: string, next: LivePrice) {
  prices.set(symbol, next);
  dirty.add(symbol);
  frame ||= requestAnimationFrame(paint);
}

/** `every` follows each trade. Leave it out for lists, which then change about once a second. */
export function followPrice(symbol: string, fn: () => void, every = false): () => void {
  const group = waiting.get(symbol) ?? new Set();
  group.add(fn);
  waiting.set(symbol, group);
  const topics: Topic[] = every ? [`ticker:${symbol}`, `trade:${symbol}`] : [`ticker:${symbol}`];
  const stops = topics.map((topic) =>
    live.watch(topic, (e, feed) => {
      if (e.kind === "candle") return;
      const old = prices.get(symbol);
      if (old && old.feed === feed.id && e.at < old.at) return;
      const change24h = e.kind === "ticker" ? e.change24h : old?.feed === feed.id ? old.change24h : null;
      save(symbol, { price: e.price, change24h, at: e.at, feed: feed.id });
    }),
  );
  return () => {
    group.delete(fn);
    stops.forEach((stop) => stop());
  };
}

/**
 * Fills a list of coins at once, before their first trades arrive. A live price is never replaced by it. If it fails,
 * the prices come one by one as before.
 */
export async function loadFirstPrices(symbols: readonly string[]): Promise<void> {
  const missing = symbols.filter((s) => !prices.has(s));
  if (missing.length === 0 || FEEDS[0]?.id !== "binance") return;
  try {
    for (const { symbol, price, change24h, at } of await binanceFirstPrices(missing)) if (!prices.has(symbol)) save(symbol, { price, change24h, at, feed: "binance" });
  } catch {
    // Then the live connection fills the list.
  }
}

export const lastPrice = (symbol: string) => prices.get(symbol) ?? null;

const nothing = () => () => {};

/** Null as the symbol follows nothing, for a row that is scrolled out of sight. */
export function useLivePrice(symbol: string | null, every = false): LivePrice | null {
  const subscribe = useMemo(() => (symbol === null ? nothing : (fn: () => void) => followPrice(symbol, fn, every)), [symbol, every]);
  return useSyncExternalStore(subscribe, () => (symbol === null ? null : lastPrice(symbol)), () => null);
}

function steadyPrice(symbol: string) {
  let value = lastPrice(symbol);
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    get: () => value,
    subscribe(fn: () => void) {
      const next = () => {
        timer = undefined;
        value = lastPrice(symbol);
        fn();
      };
      const stop = followPrice(
        symbol,
        () => {
          if (value === null) next();
          else timer ??= setTimeout(next, 500);
        },
        true,
      );
      return () => {
        clearTimeout(timer);
        timer = undefined;
        stop();
      };
    },
  };
}

/** The same price, at most twice a second. For parts that do a lot of work with it. */
export function useSteadyPrice(symbol: string): LivePrice | null {
  const store = useMemo(() => steadyPrice(symbol), [symbol]);
  return useSyncExternalStore(store.subscribe, store.get, () => null);
}

/** Live candles of one coin. `onFrame` runs at most once per frame, outside React, for drawing. */
export function useSeries(symbol: string, interval: LiveInterval, onFrame: (s: SeriesState) => void) {
  const draw = useRef(onFrame);
  const series = useRef<ReturnType<typeof createSeries> | null>(null);
  const [info, setInfo] = useState({ loading: true, failed: false, empty: true });
  useEffect(() => {
    draw.current = onFrame;
  });
  useEffect(() => {
    let id = 0;
    const mine = createSeries(live, symbol, interval, () => {
      id ||= requestAnimationFrame(() => {
        id = 0;
        const s = mine.state();
        draw.current(s);
        setInfo((old) => {
          const next = { loading: s.loading, failed: s.failed, empty: s.candles.length === 0 };
          return old.loading === next.loading && old.failed === next.failed && old.empty === next.empty ? old : next;
        });
      });
    });
    series.current = mine;
    draw.current(mine.state());
    return () => {
      cancelAnimationFrame(id);
      mine.stop();
    };
  }, [symbol, interval]);
  return { ...info, series };
}
