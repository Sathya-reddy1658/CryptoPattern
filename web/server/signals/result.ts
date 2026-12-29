/** Exact decimal arithmetic on whole numbers, so results never depend on floating-point rounding. */
const PLACES = 12;
const ZERO = BigInt(0);
const UNIT = BigInt(10) ** BigInt(PLACES);

function toUnits(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(PLACES, "0"));
}

/** Price move in the call's favour minus round-trip fees, as a fraction with 6 decimals. No leverage. */
export function resultAfterFees(direction: "long" | "short", entry: string, exit: string, feesRate: string): string {
  const move = (toUnits(exit) - toUnits(entry)) * BigInt(direction === "long" ? 1 : -1);
  const result = (move * UNIT) / toUnits(entry) - toUnits(feesRate);
  const divisor = BigInt(10) ** BigInt(PLACES - 6);
  const size = result < ZERO ? -result : result;
  const rounded = (size + divisor / BigInt(2)) / divisor;
  const digits = rounded.toString().padStart(7, "0");
  return `${result < ZERO && rounded > ZERO ? "-" : ""}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}
