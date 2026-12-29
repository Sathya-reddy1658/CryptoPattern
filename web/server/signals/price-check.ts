import type { PriceCheck } from "@/lib/contracts";
import { fetchLivePrice } from "../market/exchange";

/** A typed price this far from the market, as a fraction, needs a second confirmation. */
export const FAR_FROM_MARKET = 0.01;

export interface MarketCheck {
  /** Live price when the entry was saved, or null if it could not be fetched. */
  marketPrice: string | null;
  priceCheck: PriceCheck;
}

/** Thrown before anything is saved, so the owner can fix a typing mistake or confirm. */
export class FarFromMarketError extends Error {
  constructor(
    readonly typed: string,
    readonly marketPrice: string,
  ) {
    super("The typed price is far from the market price");
  }
}

/** Signed distance of the typed price from the market, as a fraction. */
export const gapFromMarket = (typed: string, market: string) => (Number(typed) - Number(market)) / Number(market);

export async function checkPrice(symbol: string, typed: string, acceptFar: boolean): Promise<MarketCheck> {
  const marketPrice = await fetchLivePrice(symbol);
  if (marketPrice === null) return { marketPrice, priceCheck: "not-verified" };
  if (Math.abs(gapFromMarket(typed, marketPrice)) <= FAR_FROM_MARKET) return { marketPrice, priceCheck: "near-market" };
  if (!acceptFar) throw new FarFromMarketError(typed, marketPrice);
  return { marketPrice, priceCheck: "far-from-market" };
}
