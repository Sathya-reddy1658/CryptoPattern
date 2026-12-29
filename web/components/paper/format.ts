import { showPrice } from "./draw";

export { showPrice };
const cents = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const minus = (text: string) => text.replace("-", "−");
/** 1,250.50 */
export const usdt = (n: number | string) => minus(cents.format(Number(n)));
/** 100, or 18.77: no zeros that say nothing. */
export const money = (n: number | string) => usdt(n).replace(/\.00$/, "");
/** On the shape: whole numbers, so 100.04 after a fill does not look like another plan. Small amounts keep their cents. */
export const whole = (n: number | string) => money(Math.abs(Number(n)) >= 10 ? Math.round(Number(n)) : n);
/** +12.30 or −4.10 */
export const signed = (n: number | string) => (Number(n) > 0 ? "+" : "") + usdt(Math.abs(Number(n)) < 0.005 ? 0 : n);
export const share = (n: number, digits = 1) => {
  const text = (n * 100).toFixed(digits);
  // Never "−0.0%".
  return Number(text) === 0 ? `${Math.abs(Number(text)).toFixed(digits)}%` : `${n > 0 ? "+" : ""}${minus(text)}%`;
};
export const toneOf = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down-soft" : "");
export const coinOf = (symbol: string) => symbol.replace(/USDT$/, "");
/** In the visitor's own time: 4 Jan, 15:20. Only used after the page has loaded. */
export const when = (at: string) =>
  new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
