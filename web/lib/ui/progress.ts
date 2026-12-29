import type { LearningStreak, ProgressResponse } from "@/lib/contracts";
import type { Totals } from "./backend-types";

/** Pure rules for streaks and scores, shared by the mock API and the screens. */

export const FREEZE_DAYS = 2;

export const emptyProgress: ProgressResponse = {
  lessons: [],
  streak: { currentDays: 0, longestDays: 0, lastActiveDate: null, freezeDaysLeft: FREEZE_DAYS },
};

export const emptyTotals: Totals = { played: 0, correct: 0, currentStreak: 0, bestStreak: 0, expectedByChance: 0 };

/** Today's date in India as YYYY-MM-DD. */
export function indiaDate(now: number): string {
  return new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
}

const dayNumber = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

/** One finished lesson keeps the streak. Missed days use up freeze days first. */
export function recordLearningDay(streak: LearningStreak, today: string): LearningStreak {
  const gap = streak.lastActiveDate ? dayNumber(today) - dayNumber(streak.lastActiveDate) : null;
  if (gap !== null && gap <= 0) return streak;
  const missed = gap === null ? 0 : gap - 1;
  const kept = gap !== null && missed <= streak.freezeDaysLeft;
  const currentDays = kept ? streak.currentDays + 1 : 1;
  return {
    currentDays,
    longestDays: Math.max(streak.longestDays, currentDays),
    lastActiveDate: today,
    freezeDaysLeft: kept ? streak.freezeDaysLeft - missed : FREEZE_DAYS,
  };
}

/** The streak to show today, which is zero once the freeze days have run out. */
export function visibleStreak(streak: LearningStreak, today: string): number {
  if (!streak.lastActiveDate) return 0;
  const missed = dayNumber(today) - dayNumber(streak.lastActiveDate) - 1;
  return missed <= streak.freezeDaysLeft ? streak.currentDays : 0;
}

export function recordGuess(t: Totals, correct: boolean, chanceRate = 0.5): Totals {
  const currentStreak = correct ? t.currentStreak + 1 : 0;
  return {
    played: t.played + 1,
    correct: t.correct + (correct ? 1 : 0),
    currentStreak,
    bestStreak: Math.max(t.bestStreak, currentStreak),
    expectedByChance: t.expectedByChance + chanceRate,
  };
}

/** Chance of each score from 0 to n when every answer is a coin toss. */
export function coinTossOdds(n: number, p = 0.5): number[] {
  const odds = [Math.pow(1 - p, n)];
  for (let k = 1; k <= n; k++) odds.push((odds[k - 1] * (n - k + 1) * p) / (k * (1 - p)));
  return odds;
}

/** The middle range, even on both sides, that luck alone lands in at least `cover` of the time. */
export function luckRange(n: number, cover = 0.85, p = 0.5): [number, number] {
  const odds = coinTossOdds(n, p);
  let lo = Math.floor(n * p);
  let hi = Math.ceil(n * p);
  const inside = () => odds.slice(lo, hi + 1).reduce((a, b) => a + b, 0);
  while (inside() < cover && (lo > 0 || hi < n)) {
    lo = Math.max(0, lo - 1);
    hi = Math.min(n, hi + 1);
  }
  return [lo, hi];
}
