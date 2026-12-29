import type { Locale } from "@/lib/contracts";

export type Text = Record<Locale, string>;

/** Hinglish pages live under /hinglish. */
export function href(locale: Locale, path: string): string {
  // Links inside Hinglish copy already carry the prefix.
  if (locale === "en" || path === "/hinglish" || path.startsWith("/hinglish/")) return path;
  return path === "/" ? "/hinglish" : `/hinglish${path}`;
}

/** The same page in the other language. */
export function swapLocale(pathname: string): string {
  if (pathname === "/hinglish") return "/";
  if (pathname.startsWith("/hinglish/")) return pathname.slice("/hinglish".length);
  return pathname === "/" ? "/hinglish" : `/hinglish${pathname}`;
}

/** BCP 47 tag: Hinglish is Hindi written in Latin letters. */
export const langTag = { en: "en-IN", hinglish: "hi-Latn" } as const;

const rupeeFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Rupees with lakh and crore commas: 150000 becomes ₹1,50,000. */
export function rupees(n: number): string {
  const v = Math.round(n);
  return `${v < 0 ? "−" : ""}₹${rupeeFormat.format(Math.abs(v))}`;
}

export function percent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 5 Mar 2025, always in UTC so server and phone agree. */
export function shortDate(value: number | string): string {
  const d = new Date(value);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
