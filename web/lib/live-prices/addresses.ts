/**
 * Which public price feeds the browser may use, best first. NEXT_PUBLIC_PRICE_FEEDS changes the list without touching
 * code, for example "bybit" or "off". Read when the site is built. See docs/live-prices.md, licences first.
 */
export type FeedId = "binance" | "bybit";

const ADDRESSES: Record<FeedId, string[]> = {
  binance: ["wss://data-stream.binance.vision", "wss://stream.binance.com", "https://data-api.binance.vision"],
  bybit: ["wss://stream.bybit.com", "https://api.bybit.com"],
};

export const FEED_IDS: FeedId[] = (process.env.NEXT_PUBLIC_PRICE_FEEDS || "binance,bybit")
  .split(",")
  .map((id) => id.trim())
  .filter((id): id is FeedId => id in ADDRESSES);

/** The only outside addresses the content security policy opens. */
export const FEED_ADDRESSES = FEED_IDS.flatMap((id) => ADDRESSES[id]);
