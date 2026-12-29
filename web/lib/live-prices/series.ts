import type { Candle } from "@/lib/contracts";
import type { LiveClient } from "./client";
import { INTERVAL_MS, type Feed, type LiveInterval } from "./types";

export interface SeriesState {
  candles: Candle[];
  /** The exchange every candle here comes from. */
  feed: Feed | null;
  loading: boolean;
  failed: boolean;
  /** No older candles exist. */
  complete: boolean;
}

/** Weekly candles open on Monday, but 1 January 1970 was a Thursday. */
const openOf = (at: number, interval: LiveInterval) => {
  const offset = interval === "1w" ? 4 * 86_400_000 : 0;
  return Math.floor((at - offset) / INTERVAL_MS[interval]) * INTERVAL_MS[interval] + offset;
};

/** Puts newer candles over older ones with the same time. Both lists are in order. */
export function merge(old: Candle[], fresh: Candle[]): Candle[] {
  if (fresh.length === 0) return old;
  const [from, to] = [fresh[0].openTime, fresh[fresh.length - 1].openTime];
  return [...old.filter((c) => c.openTime < from), ...fresh, ...old.filter((c) => c.openTime > to)];
}

/**
 * Candles of one coin: history first, then every trade moves the last candle. After a break it fetches what was missed.
 * When prices start coming from another exchange it starts over, so one chart never mixes two.
 */
export function createSeries(client: LiveClient, symbol: string, interval: LiveInterval, onChange: () => void) {
  let state: SeriesState = { candles: [], feed: null, loading: true, failed: false, complete: false };
  let gone = false;
  let run = 0;
  let again: ReturnType<typeof setTimeout> | undefined;
  let lastCandleAt = 0;
  let older = false;

  const set = (next: Partial<SeriesState>) => {
    if (gone) return;
    state = { ...state, ...next };
    onChange();
  };

  async function load(feed: Feed) {
    const mine = ++run;
    clearTimeout(again);
    const same = state.feed === feed && state.candles.length > 1;
    // The last two are fetched again: they may have been unfinished when the line broke.
    const from = same ? state.candles[state.candles.length - 2].openTime : undefined;
    if (!same) set({ candles: [], feed, loading: true, failed: false, complete: false });
    try {
      let fresh = await feed.history(symbol, interval, { from });
      if (gone || mine !== run) return;
      // Away for longer than one answer covers: start over instead of leaving a hole.
      const whole = from === undefined || fresh.length < 500;
      if (!whole) fresh = await feed.history(symbol, interval);
      if (gone || mine !== run) return;
      set({ candles: whole ? merge(state.candles, fresh) : fresh, loading: false, failed: false });
    } catch {
      if (gone || mine !== run) return;
      set({ loading: false, failed: true });
      again = setTimeout(() => void load(feed), 4_000);
    }
  }

  const stops = [
    client.onReturn((feed) => void load(feed)),
    client.watch(`candle:${symbol}:${interval}`, (e, feed) => {
      if (e.kind !== "candle" || feed !== state.feed || state.loading) return;
      lastCandleAt = e.at;
      set({ candles: merge(state.candles, [e.candle]) });
    }),
    client.watch(`trade:${symbol}`, (e, feed) => {
      if (e.kind !== "trade" || feed !== state.feed || state.loading || e.at < lastCandleAt) return;
      const last = state.candles[state.candles.length - 1];
      if (!last) return;
      const openTime = openOf(e.at, interval);
      if (openTime < last.openTime) return;
      const { price } = e;
      const next =
        openTime > last.openTime
          ? { openTime, open: price, high: price, low: price, close: price, volume: 0 }
          : { ...last, high: Math.max(last.high, price), low: Math.min(last.low, price), close: price };
      set({ candles: openTime > last.openTime ? [...state.candles, next] : [...state.candles.slice(0, -1), next] });
    }),
  ];
  // The line may be open already, because something else on the page uses it.
  const { feed, status } = client.state();
  if (feed && status === "live") void load(feed);

  return {
    state: () => state,
    /** Fetches the page of candles before the first one. */
    async loadOlder() {
      const { feed, candles, complete, loading } = state;
      if (older || !feed || complete || loading || candles.length === 0 || candles.length > 6_000) return;
      older = true;
      try {
        const fresh = await feed.history(symbol, interval, { before: candles[0].openTime });
        if (feed === state.feed) set({ candles: merge(state.candles, fresh), complete: fresh.length === 0 });
      } catch {
        // Scrolling again asks again.
      } finally {
        older = false;
      }
    },
    stop() {
      gone = true;
      clearTimeout(again);
      stops.forEach((fn) => fn());
    },
  };
}

export type Series = ReturnType<typeof createSeries>;
