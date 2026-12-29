"use client";

import { useSyncExternalStore } from "react";
import { getTickers } from "./api";

/** One shared price feed for the page: every card reads the same numbers, and the server is asked once per 15 seconds. */
export interface Prices {
  of: Record<string, number>;
  coins: string[];
  /** False when the last answer failed or was old. Then no "price now" is shown. */
  fresh: boolean;
}
const none: Prices = { of: {}, coins: [], fresh: false };
let current = none;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

async function load() {
  if (document.hidden) return;
  try {
    const r = await getTickers();
    current = { of: Object.fromEntries(r.tickers.map((t) => [t.symbol, t.price])), coins: r.tickers.map((t) => t.coin), fresh: !r.stale };
  } catch {
    current = { ...current, fresh: false };
  }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  if (listeners.size === 1) {
    void load();
    timer = setInterval(load, 15_000);
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size) clearInterval(timer);
  };
}
export const usePrices = () => useSyncExternalStore(subscribe, () => current, () => none);
