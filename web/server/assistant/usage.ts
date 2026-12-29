import { createHmac } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { assistantUsage } from "@/db/schema";
import type { AssistantUsage } from "@/lib/contracts";
import { env } from "../env";
import { indiaDate } from "../streak";

/** Answers that are not counted still cost money, so they cannot be repeated without end. */
const RUNS_PER_QUESTION = 3;

const subject = (kind: "user" | "guest", id: string) =>
  createHmac("sha256", env().AUTH_SECRET).update(`assistant|${kind}|${id}`).digest("base64url");
export const userSubject = (userId: string) => subject("user", userId);
export const guestSubject = (browserId: string) => subject("guest", browserId);

export async function usedToday(who: string, now = new Date()): Promise<number> {
  const [row] = await getDb().select().from(assistantUsage).where(eq(assistantUsage.subject, who));
  return row?.day === indiaDate(now) ? row.questions : 0;
}

export function usageOf(used: number, limit: number, now = new Date()): AssistantUsage {
  const midnight = Date.parse(`${indiaDate(now)}T00:00:00+05:30`) + 86_400_000;
  return { limit, left: Math.max(0, limit - used), resetsAt: new Date(midnight).toISOString() };
}

/** Counts one question before it is answered, so many at once cannot pass the limit. False when none are left. */
export async function takeQuestion(who: string, limit: number, now = new Date()): Promise<boolean> {
  const day = indiaDate(now);
  const { questions, runs } = assistantUsage;
  const today = sql`${assistantUsage.day} = ${day}`;
  const taken = await getDb()
    .insert(assistantUsage)
    .values({ subject: who, day, questions: 1, runs: 1 })
    .onConflictDoUpdate({
      target: assistantUsage.subject,
      set: {
        day,
        questions: sql`case when ${today} then ${questions} + 1 else 1 end`,
        runs: sql`case when ${today} then ${runs} + 1 else 1 end`,
      },
      setWhere: sql`not (${today}) or (${questions} < ${limit} and ${runs} < ${limit * RUNS_PER_QUESTION})`,
    })
    .returning({ subject: assistantUsage.subject });
  return taken.length === 1;
}

/** For answers that failed or were refused. */
export async function giveBack(who: string, now = new Date()) {
  await getDb()
    .update(assistantUsage)
    .set({ questions: sql`greatest(0, ${assistantUsage.questions} - 1)` })
    .where(sql`${assistantUsage.subject} = ${who} and ${assistantUsage.day} = ${indiaDate(now)}`);
}

export async function forgetUsage(db: Db, userId: string) {
  await db.delete(assistantUsage).where(eq(assistantUsage.subject, userSubject(userId)));
}
