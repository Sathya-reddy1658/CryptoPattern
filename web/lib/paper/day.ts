import type { Candle, LiveInterval, PaperResponse, PaperTrade, ReplayResponse } from "@/lib/contracts";
import { accountOf, checkBalance, endedAt } from "./account";
import { PaperFailure, type PaperClient } from "./client";
import { plain } from "./decimal";
import { applyCandle, cancelTrade, closeTrade, editTrade, isActive, PaperProblem, placeTrade, touches } from "./engine";
import { MAX_ACTIVE } from "./rules";

/*
 * Market replay: one past day, played candle by candle with the same engine as live paper trading.
 * It runs in the browser and is not part of the practice account. The candles come from a PRO route.
 *
 * One minute is the smallest candle here. If one minute touches the stop and a target, the stop counts and the trade
 * says so, because nobody can tell which came first.
 */

export const REPLAY_STEPS = { "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000 } as const satisfies Partial<Record<LiveInterval, number>>;
export type ReplayInterval = keyof typeof REPLAY_STEPS;

/** Where someone is in a day. Small enough to survive a reload. */
export interface DayProgress {
  symbol: string;
  day: string;
  /** Everything before this moment has been shown. */
  at: number;
  trades: PaperTrade[];
}

/** One-minute candles put together into larger ones. The last can be unfinished, as on a live chart. */
export function larger(candles: Candle[], step: number): Candle[] {
  const out: Candle[] = [];
  for (const c of candles) {
    const openTime = Math.floor(c.openTime / step) * step;
    const last = out[out.length - 1];
    if (last?.openTime !== openTime) out.push({ ...c, openTime });
    else out[out.length - 1] = { ...last, high: Math.max(last.high, c.high), low: Math.min(last.low, c.low), close: c.close, volume: last.volume + c.volume };
  }
  return out;
}

export interface ReplayDay {
  client: PaperClient;
  progress(): DayProgress;
  view(): PaperResponse;
  /** Only what has been shown. Later candles never leave this file. */
  shown(): Candle[];
  price(): number;
  over(): boolean;
  /** Shows the next candle of this size. At the end of the day everything still open is closed. */
  next(step: number): void;
}

export function openDay({ symbol, day, from, to, candles }: ReplayResponse, saved?: DayProgress | null): ReplayDay {
  const all = candles.map(([openTime, open, high, low, close, volume]): Candle => ({ openTime, open, high, low, close, volume }));
  const known = saved?.symbol === symbol && saved.day === day && saved.at >= from && saved.at <= to;
  let at = known ? saved.at : from;
  let trades = known ? saved.trades : [];
  let count = all.findIndex((c) => c.openTime >= at);
  if (count === -1) count = all.length;

  const price = () => all[count - 1].close;
  const now = () => ({ market: plain(price()), at });
  const over = () => at >= to;
  const view = (): PaperResponse => ({
    account: accountOf(trades, new Date(from).toISOString()),
    upToDate: true,
    now: at,
    guestImported: true,
    inJournal: [],
  });

  /** Runs one change. A refused one changes nothing. */
  const change = async (run: () => PaperTrade[]) => {
    if (over()) throw new PaperFailure("day-over");
    try {
      trades = run();
    } catch (error) {
      throw error instanceof PaperProblem ? new PaperFailure(error.problem) : error;
    }
    return view();
  };
  const one = (id: string, run: (t: PaperTrade) => PaperTrade) =>
    change(() => {
      if (!trades.some((t) => t.id === id)) throw new PaperFailure("NOT_FOUND");
      return trades.map((t) => (t.id === id ? run(t) : t));
    });
  const endAll = (actionId: string) =>
    trades.map((t) => (t.status === "open" ? closeTrade(t, 100, now(), actionId) : t.status === "pending" ? cancelTrade(t, at) : t));

  return {
    client: {
      guest: false,
      read: async () => view(),
      open: (id, order) =>
        change(() => {
          if (trades.some((t) => t.id === id)) return trades;
          if (trades.filter(isActive).length >= MAX_ACTIVE) throw new PaperFailure("LIMIT_REACHED");
          const trade = placeTrade(id, order, now());
          checkBalance(trades, order.margin, order.leverage);
          return [...trades, trade];
        }),
      edit: (id, edit) => one(id, (t) => editTrade(t, edit, now())),
      close: (id, percent, actionId) => one(id, (t) => closeTrade(t, percent, now(), actionId)),
      cancel: (id) => one(id, (t) => cancelTrade(t, at)),
      closeAll: (actionId) => change(() => endAll(actionId)),
      reset: async () => {
        at = from;
        trades = [];
        count = all.findIndex((c) => c.openTime >= from);
        return view();
      },
      past: async () => ({ trades: trades.filter((t) => !isActive(t)).sort((a, b) => endedAt(b) - endedAt(a)), nextCursor: null }),
    },
    progress: () => ({ symbol, day, at, trades }),
    view,
    shown: () => all.slice(0, count),
    price,
    over,
    next(step) {
      if (over()) return;
      const until = Math.min(to, (Math.floor(at / step) + 1) * step);
      for (; count < all.length && all[count].openTime < until; count++) {
        const c = all[count];
        trades = trades.map((t) => (isActive(t) && touches(t, c) ? applyCandle(t, c, "1m") : t));
      }
      at = until;
      trades = trades.map((t) => (isActive(t) ? { ...t, checkedUntil: at } : t));
      if (over()) trades = endAll("day-over");
    },
  };
}
