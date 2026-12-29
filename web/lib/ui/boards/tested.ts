import "server-only";
import type { Art } from "../board-types";
import { getStudy } from "../study";

type T = (en: string, hi: string) => string;

/** Every case of one of our tests as a square: worked, failed, and neither in time. The line is what random entries scored. */
export function tested(id: string, t: T): Art {
  const s = getStudy(id);
  if (!s || s.chanceRate == null) throw new Error(`study/results/${id}.json is missing`);
  const [worked, failed] = [s.successRate, s.failureRate].map((r) => Math.round(r * s.sampleSize));
  const chance = `${(s.chanceRate * 100).toFixed(1)}%`;
  return {
    kit: "count",
    total: s.sampleSize,
    unit: t("tested cases", "case test kiye"),
    sets: [{ name: "4h", parts: [{ n: worked, ink: "up", word: t("worked", "chale") }, { n: failed, ink: "down", word: t("failed", "fail") }, { n: s.sampleSize - worked - failed, ink: "grey", word: t("neither", "kuch nahi") }] }],
    chance: { at: s.chanceRate, word: t(`Random entries: ${chance} worked`, `Tukka: ${chance} chala`) },
  };
}

export const period = (t: T) => t("Bitcoin and Ethereum, 2017 to 2026", "Bitcoin aur Ethereum, 2017 se 2026");
