import type { LearningStreak } from "@/lib/contracts";

/*
 * Daily learning streak, in India time.
 * - Finishing a lesson or a quiz counts for the day. The candle game does not.
 * - A missed day uses one freeze day. Everyone starts with 2, and 7 days in a row earns one back (2 at most).
 * - Missing more days than there are freezes starts a new streak with fresh freezes.
 */
export const MAX_FREEZES = 2;
const EARN_EVERY = 7;

export const NO_STREAK: LearningStreak = { currentDays: 0, longestDays: 0, lastActiveDate: null, freezeDaysLeft: MAX_FREEZES };

const indiaFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD in India. */
export const indiaDate = (now: Date) => indiaFormat.format(now);

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** The streak as it stands today: missed days already use up freezes or end it. */
export function streakToday(streak: LearningStreak, today: string): LearningStreak {
  if (!streak.lastActiveDate) return streak;
  const missed = Math.max(0, daysBetween(streak.lastActiveDate, today) - 1);
  if (missed > streak.freezeDaysLeft) return { ...streak, currentDays: 0, freezeDaysLeft: MAX_FREEZES };
  return { ...streak, freezeDaysLeft: streak.freezeDaysLeft - missed };
}

export function recordActivity(streak: LearningStreak, today: string): LearningStreak {
  if (streak.lastActiveDate && daysBetween(streak.lastActiveDate, today) <= 0) return streak;
  const now = streakToday(streak, today);
  const currentDays = now.currentDays + 1;
  const earned = currentDays % EARN_EVERY === 0 ? 1 : 0;
  return {
    currentDays,
    longestDays: Math.max(now.longestDays, currentDays),
    lastActiveDate: today,
    freezeDaysLeft: Math.min(MAX_FREEZES, now.freezeDaysLeft + earned),
  };
}
