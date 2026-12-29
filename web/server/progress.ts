import { and, asc, count, eq, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { lessonProgress, levelCompletions, streaks } from "@/db/schema";
import type { LearningStreak, ProgressResponse, ProgressUpdateRequest } from "@/lib/contracts";
import { courseLevels } from "./course";
import { HttpError } from "./http";
import { lockUser } from "./lock";
import { indiaDate, NO_STREAK, recordActivity, streakToday } from "./streak";

/** Far above real use. Stops one account from filling the database. */
const MAX_LESSONS = 1000;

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

/** Records each level whose lessons are now all finished. The first time counts. */
async function saveLevels(db: Db, userId: string, now: Date) {
  const rows = await db
    .select({ slug: lessonProgress.lessonSlug })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.status, "completed")));
  const done = new Set(rows.map((r) => r.slug));
  const finished = (await courseLevels()).filter((l) => l.lessons.every((slug) => done.has(slug)));
  if (finished.length > 0)
    await db.insert(levelCompletions).values(finished.map((l) => ({ userId, level: l.level, completedAt: now }))).onConflictDoNothing();
}

export async function getProgress(userId: string, now = new Date()): Promise<ProgressResponse> {
  const db = getDb();
  const [lessons, streak, levels, finished] = await Promise.all([
    db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)).orderBy(asc(lessonProgress.updatedAt)),
    readStreak(db, userId),
    courseLevels(),
    db.select().from(levelCompletions).where(eq(levelCompletions.userId, userId)),
  ]);
  const done = new Set(lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
  return {
    lessons: lessons.map((l) => ({ lessonSlug: l.lessonSlug, status: l.status, updatedAt: l.updatedAt.toISOString() })),
    streak: streakToday(streak, indiaDate(now)),
    levels: levels.map(({ level, lessons: slugs }) => ({
      level,
      completedLessons: slugs.filter((slug) => done.has(slug)).length,
      totalLessons: slugs.length,
      completedAt: finished.find((f) => f.level === level)?.completedAt.toISOString() ?? null,
    })),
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
    if (update.status === "completed") {
      await saveActivity(tx, userId, now);
      await saveLevels(tx, userId, now);
    }
  });
  return getProgress(userId, now);
}
