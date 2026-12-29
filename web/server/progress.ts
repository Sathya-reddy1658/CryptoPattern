import { asc, count, eq, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { lessonProgress, quizResults, streaks, users } from "@/db/schema";
import type { LearningStreak, ProgressResponse, ProgressUpdateRequest, QuizResultRequest } from "@/lib/contracts";
import { HttpError } from "./http";
import { indiaDate, NO_STREAK, recordActivity, streakToday } from "./streak";

/** Far above real use. Stops one account from filling the database. */
const MAX_LESSONS = 1000;
const MAX_QUIZ_RESULTS = 2000;

const streakColumns = {
  currentDays: streaks.currentDays,
  longestDays: streaks.longestDays,
  lastActiveDate: streaks.lastActiveDate,
  freezeDaysLeft: streaks.freezeDaysLeft,
};

async function readStreak(db: Db, userId: string): Promise<LearningStreak> {
  const [row] = await db.select(streakColumns).from(streaks).where(eq(streaks.userId, userId));
  return row ?? NO_STREAK;
}

async function saveActivity(db: Db, userId: string, now: Date) {
  const next = recordActivity(await readStreak(db, userId), indiaDate(now));
  const row = { ...next, lastActiveDate: next.lastActiveDate ?? indiaDate(now) };
  await db.insert(streaks).values({ userId, ...row }).onConflictDoUpdate({ target: streaks.userId, set: row });
}

/** Makes one person's writes wait for each other, so two taps at once cannot count twice or pass a limit. */
async function lockUser(db: Db, userId: string) {
  await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
}

export async function getProgress(userId: string, now = new Date()): Promise<ProgressResponse> {
  const db = getDb();
  const [lessons, streak] = await Promise.all([
    db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)).orderBy(asc(lessonProgress.updatedAt)),
    readStreak(db, userId),
  ]);
  return {
    lessons: lessons.map((l) => ({ lessonSlug: l.lessonSlug, status: l.status, updatedAt: l.updatedAt.toISOString() })),
    streak: streakToday(streak, indiaDate(now)),
  };
}

export async function updateProgress(userId: string, update: ProgressUpdateRequest, now = new Date()) {
  await getDb().transaction(async (tx) => {
    await lockUser(tx, userId);
    const [{ total }] = await tx
      .select({ total: count() })
      .from(lessonProgress)
      .where(sql`${lessonProgress.userId} = ${userId} and ${lessonProgress.lessonSlug} <> ${update.lessonSlug}`);
    if (total >= MAX_LESSONS) throw new HttpError(409, "LIMIT_REACHED", "Too many lessons saved for one account.");
    await tx
      .insert(lessonProgress)
      .values({ userId, ...update, updatedAt: now })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonSlug],
        // Reopening a finished lesson does not undo it.
        set: {
          locale: update.locale,
          updatedAt: now,
          status: sql`case when ${lessonProgress.status} = 'completed' then 'completed' else excluded.status end`,
        },
      });
    if (update.status === "completed") await saveActivity(tx, userId, now);
  });
  return getProgress(userId, now);
}

export async function saveQuizResult(userId: string, result: QuizResultRequest, now = new Date()) {
  await getDb().transaction(async (tx) => {
    await lockUser(tx, userId);
    const [{ total }] = await tx.select({ total: count() }).from(quizResults).where(eq(quizResults.userId, userId));
    if (total >= MAX_QUIZ_RESULTS) throw new HttpError(409, "LIMIT_REACHED", "Too many quiz results saved for one account.");
    await tx.insert(quizResults).values({ userId, ...result, createdAt: now });
    await saveActivity(tx, userId, now);
  });
}
