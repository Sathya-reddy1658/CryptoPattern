"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { live, useLivePrice, type LiveStatus } from "@/lib/live-prices";
import { usePrices } from "@/lib/ui/prices";

/** False while the part is off screen: then nothing follows the exchange and nothing moves. */
export const Awake = createContext(true);

/** Only the word, so a new price does not redraw everything that shows the status. */
const useStatus = () => useSyncExternalStore<LiveStatus>(live.subscribe, () => live.state().status, () => "off");

export type PriceSource = "live" | "polled" | "none";

/**
 * The price of one coin, at most about once a second. It comes straight from the exchange when that line is up, and
 * otherwise from our own server every 15 seconds. Null when neither is fresh, and then nobody may show a "price now".
 */
export function useSignalPrice(symbol: string | null): number | null {
  const awake = useContext(Awake);
  const direct = useLivePrice(awake ? symbol : null);
  const status = useStatus();
  const prices = usePrices();
  if (symbol === null) return null;
  if (status === "live" && direct) return direct.price;
  return prices.fresh ? (prices.of[symbol] ?? null) : null;
}

export function usePriceSource(): PriceSource {
  const status = useStatus();
  const { fresh } = usePrices();
  return status === "live" ? "live" : fresh ? "polled" : "none";
}
