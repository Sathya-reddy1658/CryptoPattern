import type { CandleInterval } from "./api";

/**
 * Shape of study/results/<studyId>.json.
 * Rates and percentages are fractions: 0.42 means 42%.
 */
export interface PatternStudyResult {
  studyId: string;
  /** Number of times the pattern was found and tested. */
  sampleSize: number;
  /** ISO dates, YYYY-MM-DD, both inclusive. */
  period: { from: string; to: string };
  timeframe: CandleInterval;
  /** Total fees assumed for one round trip (entry plus exit), as a fraction. */
  feesAssumed: number;
  /** Null only when sampleSize is 0. */
  successRate: number | null;
  /** Null only when sampleSize is 0. May not add up to 1 with successRate if some cases were unclear. */
  failureRate: number | null;
  /** Average price move after the pattern, as a signed fraction. Null only when sampleSize is 0. */
  averageMove: number | null;
}
