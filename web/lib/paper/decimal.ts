/** Exact decimal maths on whole numbers. Used by the browser and the server, so both always agree. */
const PLACES = 12;
export const ZERO = BigInt(0);
export const ONE = BigInt(10) ** BigInt(PLACES);

export type Rounding = "floor" | "ceil";

/** Reads plain digits such as "64250.5". */
export function dec(value: string): bigint {
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(whole + fraction.slice(0, PLACES).padEnd(PLACES, "0"));
  return negative ? -size : size;
}

/** Writes plain digits without extra zeros. */
export function text(value: bigint): string {
  const digits = (value < ZERO ? -value : value).toString().padStart(PLACES + 1, "0");
  const fraction = digits.slice(-PLACES).replace(/0+$/, "");
  return `${value < ZERO ? "-" : ""}${digits.slice(0, -PLACES)}${fraction && `.${fraction}`}`;
}

/** A number from a candle as plain digits, never "1.2e-7". */
export function plain(value: number): string {
  const digits = String(value);
  return digits.includes("e") ? value.toFixed(PLACES).replace(/\.?0+$/, "") : digits;
}

function divide(a: bigint, b: bigint, rounding: Rounding): bigint {
  const quotient = a / b;
  if (a % b === ZERO) return quotient;
  const negative = a < ZERO !== b < ZERO;
  if (rounding === "floor") return negative ? quotient - BigInt(1) : quotient;
  return negative ? quotient : quotient + BigInt(1);
}

export const mul = (a: bigint, b: bigint, rounding: Rounding = "floor") => divide(a * b, ONE, rounding);
export const div = (a: bigint, b: bigint, rounding: Rounding = "floor") => divide(a * ONE, b, rounding);

/** Keeps this many decimals. "floor" always means towards minus infinity, so losses never look smaller. */
export function round(value: bigint, places: number, rounding: Rounding = "floor"): bigint {
  const unit = BigInt(10) ** BigInt(PLACES - places);
  return divide(value, unit, rounding) * unit;
}

export const max = (a: bigint, b: bigint) => (a > b ? a : b);
export const min = (a: bigint, b: bigint) => (a < b ? a : b);
export const sum = (values: string[]) => values.reduce((total, v) => total + dec(v), ZERO);
