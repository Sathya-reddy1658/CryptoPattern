import type { Candle } from "@/lib/contracts";
import { FEED_IDS, type FeedId } from "./addresses";
import type { Feed, FeedEvent, LiveInterval, Topic } from "./types";

const parts = (topic: Topic) => topic.split(":") as ["ticker" | "trade" | "candle", string, LiveInterval];

async function ask<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000), credentials: "omit", referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error(`Prices answered ${response.status}`);
  return response.json();
}

/* ---------- Binance spot, market data only ---------- */

export const BINANCE_REST = "https://data-api.binance.vision";
type Kline = [number, string, string, string, string, string];
const candleOf = ([openTime, open, high, low, close, volume]: Kline): Candle => ({
  openTime: Number(openTime),
  open: Number(open),
  high: Number(high),
  low: Number(low),
  close: Number(close),
  volume: Number(volume),
});

export async function binanceCandles(symbol: string, interval: string, options: { startTime?: number; endTime?: number; limit?: number }): Promise<Candle[]> {
  const query = new URLSearchParams({ symbol, interval });
  for (const [key, value] of Object.entries(options)) if (value !== undefined) query.set(key, String(value));
  return (await ask<Kline[]>(`${BINANCE_REST}/api/v3/klines?${query}`)).map(candleOf);
}

/** One price and 24-hour change for each of these coins, in one request, so a list is never empty while it waits for trades. */
export async function binanceFirstPrices(symbols: readonly string[]): Promise<Extract<FeedEvent, { kind: "ticker" }>[]> {
  const list = await ask<{ symbol: string; lastPrice: string; openPrice: string; closeTime: number }[]>(
    `${BINANCE_REST}/api/v3/ticker/24hr?type=MINI&symbols=${encodeURIComponent(JSON.stringify(symbols))}`,
  );
  return list
    .map((t) => ({ kind: "ticker" as const, symbol: t.symbol, price: Number(t.lastPrice), change24h: Number(t.lastPrice) / Number(t.openPrice) - 1, at: Number(t.closeTime) }))
    .filter((t) => t.price > 0 && t.at > 0 && Number.isFinite(t.change24h));
}

let requests = 0;
export const binance: Feed = {
  id: "binance",
  name: "Binance spot",
  urls: ["wss://data-stream.binance.vision/stream", "wss://stream.binance.com/stream"],
  request: (topics, on) => {
    const params = topics.map((t) => {
      const [kind, symbol, interval] = parts(t);
      const s = symbol.toLowerCase();
      return kind === "ticker" ? `${s}@miniTicker` : kind === "trade" ? `${s}@aggTrade` : `${s}@kline_${interval}`;
    });
    return params.length ? [JSON.stringify({ method: on ? "SUBSCRIBE" : "UNSUBSCRIBE", params, id: ++requests })] : [];
  },
  read(message) {
    const d = JSON.parse(message).data;
    if (!d) return null;
    if (d.e === "aggTrade") return [{ kind: "trade", symbol: d.s, price: Number(d.p), at: d.T }];
    if (d.e === "24hrMiniTicker") return [{ kind: "ticker", symbol: d.s, price: Number(d.c), change24h: Number(d.c) / Number(d.o) - 1, at: d.E }];
    if (d.e === "kline") {
      const { t, o, h, l, c, v, i } = d.k;
      return [{ kind: "candle", symbol: d.s, interval: i, candle: candleOf([t, o, h, l, c, v]), at: d.E }];
    }
    return d.e === "serverShutdown" ? "restart" : null;
  },
  history: (symbol, interval, { before, from, limit = 500 } = {}) =>
    binanceCandles(symbol, interval, { startTime: from, endTime: before && before - 1, limit }),
};

/* ---------- Bybit spot ---------- */

const BYBIT_INTERVAL: Record<LiveInterval, string> = { "1m": "1", "5m": "5", "15m": "15", "1h": "60", "4h": "240", "1d": "D", "1w": "W" };
const fromBybit = Object.fromEntries(Object.entries(BYBIT_INTERVAL).map(([ours, theirs]) => [theirs, ours])) as Record<string, LiveInterval>;

export const bybit: Feed = {
  id: "bybit",
  name: "Bybit spot",
  urls: ["wss://stream.bybit.com/v5/public/spot"],
  ping: JSON.stringify({ op: "ping" }),
  request: (topics, on) => {
    const args = topics.map((t) => {
      const [kind, symbol, interval] = parts(t);
      return kind === "ticker" ? `tickers.${symbol}` : kind === "trade" ? `publicTrade.${symbol}` : `kline.${BYBIT_INTERVAL[interval]}.${symbol}`;
    });
    // At most 10 topics in one message.
    return Array.from({ length: Math.ceil(args.length / 10) }, (_, i) =>
      JSON.stringify({ op: on ? "subscribe" : "unsubscribe", args: args.slice(i * 10, i * 10 + 10) }),
    );
  },
  read(message): FeedEvent[] | null {
    const m = JSON.parse(message);
    if (typeof m.topic !== "string") return null;
    const [kind, a, b] = m.topic.split(".");
    if (kind === "publicTrade") return m.data.map((t: { s: string; p: string; T: number }) => ({ kind: "trade", symbol: t.s, price: Number(t.p), at: t.T }));
    if (kind === "tickers")
      return [{ kind: "ticker", symbol: a, price: Number(m.data.lastPrice), change24h: Number(m.data.price24hPcnt), at: m.ts }];
    if (kind === "kline")
      return m.data.map((k: { start: number; open: string; high: string; low: string; close: string; volume: string }) => ({
        kind: "candle",
        symbol: b,
        interval: fromBybit[a],
        candle: candleOf([k.start, k.open, k.high, k.low, k.close, k.volume]),
        at: m.ts,
      }));
    return null;
  },
  async history(symbol, interval, { before, from, limit = 500 } = {}) {
    const query = new URLSearchParams({ category: "spot", symbol, interval: BYBIT_INTERVAL[interval], limit: String(limit) });
    if (before) query.set("end", String(before - 1));
    if (from) query.set("start", String(from));
    const answer = await ask<{ retCode: number; result: { list: Kline[] } }>(`https://api.bybit.com/v5/market/kline?${query}`);
    if (answer.retCode !== 0) throw new Error(`Prices answered ${answer.retCode}`);
    return answer.result.list.map(candleOf).reverse();
  },
};

const ALL: Record<FeedId, Feed> = { binance, bybit };
export const FEEDS = FEED_IDS.map((id) => ALL[id]);
