import type { SignalDirection } from "@/lib/contracts";

/** Exact decimal arithmetic on whole numbers, so results never depend on floating-point rounding. */
const PLACES = 12;
const ZERO = BigInt(0);
const UNIT = BigInt(10) ** BigInt(PLACES);

function toUnits(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(PLACES, "0"));
}

/** A number from a candle as plain digits, never "1.2e-7". */
export function plain(value: number): string {
  const text = String(value);
  return text.includes("e") ? value.toFixed(PLACES).replace(/\.?0+$/, "") : text;
}

export interface Fill {
  percent: number;
  price: string;
}

/** Result of a whole trade as a fraction with 6 decimals: each part's move from the entry, minus fees. No leverage. */
export function tradeResult(direction: SignalDirection, entry: string, fills: Fill[], feesRate: string): string {
  const start = toUnits(entry);
  const gain = fills.reduce((sum, f) => sum + BigInt(f.percent) * (toUnits(f.price) - start), ZERO);
  const signed = direction === "long" ? gain : -gain;
  const result = (signed * UNIT) / (BigInt(100) * start) - toUnits(feesRate);
  const divisor = BigInt(10) ** BigInt(PLACES - 6);
  const size = result < ZERO ? -result : result;
  const rounded = (size + divisor / BigInt(2)) / divisor;
  const digits = rounded.toString().padStart(7, "0");
  return `${result < ZERO && rounded > ZERO ? "-" : ""}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}
