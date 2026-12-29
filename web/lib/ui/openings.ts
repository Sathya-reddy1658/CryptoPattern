import "server-only";
import type { Locale } from "@/lib/contracts";
import { lessonScenes } from "./scenes";
import type { Scene } from "./scene-types";
import { getShape } from "./cases";
import { walkThrough } from "./walk";
import { glyphOf, type Glyph } from "./glyph";
import { lessons } from "./course";

/** The picture that opens a lesson, when it is not simply the strongest kind. */
const CHOSEN: Record<string, number> = {
  "what-is-crypto-trading": 2,
  "coins-tokens-and-stablecoins": 2,
  "exchanges-wallets-and-keys": 0,
  "orders-and-costs": 2,
};
const STRONGEST: Scene["kind"][] = ["build", "days", "chart", "pair", "hide", "dots", "toss", "size", "bars"];

/** New lessons get the strongest picture they have, so they open well without extra work. */
export function openingScene(slug: string, locale: Locale): Scene | null {
  const all = lessonScenes(slug, locale);
  const own = all[CHOSEN[slug] ?? -1];
  if (own) return own;
  for (const kind of STRONGEST) {
    const found = all.find((s) => s?.kind === kind);
    if (found) return found;
  }
  return null;
}

/** PRO lessons have no public pictures. These are drawn from their public title only, and are examples. */
const PRO_ART: Record<string, () => Scene> = {
  "perpetuals-and-funding": () => bars([90, 82, 74, 66, 58, 50], "gold"),
  "open-interest": () => bars([42, 88, 30, 64], "up"),
  "reading-the-order-book": () => bars([22, 34, 96, 30, 26, 18, 40], "gold"),
  "trading-volatile-days": () => chart([100, 101, 99.5, 100.5, 88, 97, 84], 4, 5),
  "three-timeframe-walkthrough": () => chart([80, 96, 88, 108, 99, 124], 5, 14),
  "scaling-out": () => chart([100, 98, 108, 105, 116, 113, 126], 4, 23),
  "trade-breakdowns": () => chart([100, 109, 96, 104, 91, 112], 5, 34),
  "build-your-playbook": () => bars([30, 44, 40, 58, 66, 88], "gold"),
};
const bars = (values: number[], tone: "gold" | "up"): Scene => ({ kind: "bars", rows: values.map((value, i) => ({ label: "", value, show: "", tone: i % 2 ? "plain" : tone })) });
const chart = (points: number[], per: number, seed: number): Scene => ({ kind: "chart", chart: { candles: walkThrough(points, per, seed), alt: "" } });
export const proScene = (slug: string): Scene => PRO_ART[slug]?.() ?? chart([60, 80, 70, 96, 88, 120], 5, slug.length);

/** The small drawing of every lesson. */
export function lessonGlyph(slug: string, locale: Locale): Glyph {
  const l = lessons.find((x) => x.slug === slug);
  return glyphOf(l?.access === "pro" ? proScene(slug) : openingScene(slug, locale), l?.order ?? 1);
}
export const patternScene = (slug: string): Scene | null => {
  const s = getShape(slug);
  return s && { kind: "chart", chart: { candles: s.candles, alt: "" } };
};
