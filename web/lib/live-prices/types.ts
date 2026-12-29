import type { Candle, LiveInterval } from "@/lib/contracts";
import type { FeedId } from "./addresses";

export type { LiveInterval };

/** ticker: price and 24-hour change about once a second. trade: every trade. candle: the candle still forming. */
export type Topic = `ticker:${string}` | `trade:${string}` | `candle:${string}:${LiveInterval}`;

export type FeedEvent =
  | { kind: "ticker"; symbol: string; price: number; change24h: number; at: number }
  | { kind: "trade"; symbol: string; price: number; at: number }
  | { kind: "candle"; symbol: string; interval: LiveInterval; candle: Candle; at: number };

/** One exchange. A new one needs only this. */
export interface Feed {
  /** Prices from different ids are never joined in one chart. */
  id: FeedId;
  name: string;
  /** Same prices at each address, tried in order. */
  urls: string[];
  /** Messages that start or stop these topics. */
  request(topics: Topic[], on: boolean): string[];
  /** Null for anything that is not a price. "restart": the exchange asks us to connect again. */
  read(message: string): FeedEvent[] | "restart" | null;
  /** Sent every 20 seconds, if the exchange wants it. */
  ping?: string;
  /** Finished and forming candles that open before `before`, oldest first. */
  history(symbol: string, interval: LiveInterval, options?: { before?: number; from?: number; limit?: number }): Promise<Candle[]>;
}

export const INTERVAL_MS: Record<LiveInterval, number> = {
  "1m": 60_000,
  "5m": 300_000,
  "15m": 900_000,
  "1h": 3_600_000,
  "4h": 14_400_000,
  "1d": 86_400_000,
  "1w": 604_800_000,
};
