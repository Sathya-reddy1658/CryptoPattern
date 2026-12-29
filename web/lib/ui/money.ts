import type { Ohlc } from "./chart";

export type Side = "long" | "short";

/** Exchanges close a trade slightly before the money is fully gone. 0.5% is a simple, common level. */
export const MAINTENANCE = 0.005;

/** Price at which the exchange force-closes the trade. Null when it cannot happen (1x long). */
export function wipeOutPrice(entry: number, leverage: number, side: Side): number | null {
  if (side === "long") return leverage <= 1 ? null : entry * (1 - 1 / leverage + MAINTENANCE);
  return entry * (1 + 1 / leverage - MAINTENANCE);
}

/** Index of the first day that wipes the trade out, or null if it survives. */
export function wipeOutDay(days: Ohlc[], leverage: number, side: Side): number | null {
  const price = wipeOutPrice(days[0].open, leverage, side);
  if (price === null) return null;
  const i = days.findIndex((d) => (side === "long" ? d.low <= price : d.high >= price));
  return i === -1 ? null : i;
}

/** Account value in rupees at a price, before fees and funding. Never below zero. */
export function accountAt(price: number, entry: number, margin: number, leverage: number, side: Side): number {
  const move = (price / entry - 1) * (side === "long" ? 1 : -1);
  return Math.max(0, margin * (1 + leverage * move));
}

export interface PositionSize {
  /** Rupees lost if the stop is hit. */
  risk: number;
  /** Rupee value of the position. */
  position: number;
  units: number;
  stopDistance: number;
  /** True when the position is larger than the account, so it would need borrowed money. */
  needsBorrowing: boolean;
}

export function positionSize(account: number, riskPercent: number, entry: number, stop: number): PositionSize | null {
  if (!(account > 0) || !(riskPercent > 0 && riskPercent <= 100) || !(entry > 0) || !(stop > 0) || entry === stop) return null;
  const risk = (account * riskPercent) / 100;
  const stopDistance = Math.abs(entry - stop) / entry;
  const position = risk / stopDistance;
  return { risk, position, units: position / entry, stopDistance, needsBorrowing: position > account };
}

export const TAX_RATE = 0.3;
export const CESS_RATE = 0.04;
export const TDS_RATE = 0.01;

export interface SpotTrade {
  buy: number;
  sell: number;
}

/** Spot estimate: each profit is taxed alone, and losing trades cannot be set against it. */
export function spotTax(trades: SpotTrade[]) {
  let profits = 0;
  let losses = 0;
  let sold = 0;
  for (const { buy, sell } of trades) {
    const gain = sell - buy;
    if (gain > 0) profits += gain;
    else losses -= gain;
    sold += sell;
  }
  const base = profits * TAX_RATE;
  const cess = base * CESS_RATE;
  const tds = sold * TDS_RATE;
  const tax = base + cess;
  return { profits, losses, base, cess, tax, tds, balance: tax - tds };
}

/** The two readings people use for futures. Neither is confirmed. */
export function futuresTaxViews(profit: number, slab: number) {
  const p = Math.max(0, profit);
  return { asVda: p * TAX_RATE * (1 + CESS_RATE), asBusiness: p * slab * (1 + CESS_RATE) };
}

/** Reads "1,50,000" or "1.5" typed by a person. NaN when it is not a number. */
export function readNumber(text: string): number {
  const clean = text.replace(/[₹,\s]/g, "");
  return /^\d*\.?\d+$|^\d+\.$/.test(clean) ? Number(clean) : NaN;
}
