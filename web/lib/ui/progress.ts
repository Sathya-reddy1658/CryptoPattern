import type { LearningStreak, ProgressResponse } from "@/lib/contracts";

/** Pure rules for streaks, shared by the mock API and the screens. */

export const FREEZE_DAYS = 2;

export const emptyProgress: ProgressResponse = {
  lessons: [],
  streak: { currentDays: 0, longestDays: 0, lastActiveDate: null, freezeDaysLeft: FREEZE_DAYS },
};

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
