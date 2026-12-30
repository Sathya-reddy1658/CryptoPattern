import "server-only";
import { getStudy } from "@/lib/ui/study";
import type { Tested } from "./tries";

/** One of our tests, for the picture of all its cases. */
export function testedCases(id: string): Tested {
  const s = getStudy(id);
  if (!s || s.chanceRate == null) throw new Error(`study/results/${id}.json is missing`);
  return { total: s.sampleSize, worked: s.successRate, failed: s.failureRate, chance: s.chanceRate };
}
