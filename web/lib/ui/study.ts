import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { PatternStudyResult } from "@/lib/contracts";

export type TestedStudy = PatternStudyResult & { successRate: number; failureRate: number; averageMove: number; chanceRate?: number; averageMoveAfterCosts?: number; verdict?: "too-few" | "no-clear-difference" | "better-than-chance" | "worse-than-chance" };

const YEAR = 365 * 86_400_000;

/**
 * Reads study/results/<studyId>.json. Returns null when there is no result to show:
 * no file, no sample, or a period under 12 months (which must not be shown as a rate).
 */
export function getStudy(studyId: string | undefined): TestedStudy | null {
  if (!studyId || !/^[\w-]+$/.test(studyId)) return null;
  const file = path.join(process.cwd(), "study", "results", `${studyId}.json`);
  if (!existsSync(file)) return null;
  const s = JSON.parse(readFileSync(file, "utf8")) as PatternStudyResult;
  if (!s.sampleSize || s.successRate === null || s.failureRate === null || s.averageMove === null) return null;
  if (Date.parse(s.period.to) - Date.parse(s.period.from) < YEAR - 86_400_000) return null;
  return s as TestedStudy;
}
