import { desc, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { assistantSpend } from "@/db/schema";
import { env } from "../env";
import { claimJob } from "../jobs";
import { record } from "../security/log";
import { indiaDate } from "../streak";
import type { Problem, Usage } from "./model";

const { day, nanoDollars, calls, inputTokens, outputTokens } = assistantSpend;
const dailyStop = () => Math.round(env().ASSISTANT_DAILY_USD * 1e9);

/**
 * Sets the most a call can cost aside before it starts, so many calls at once cannot pass the daily stop.
 * Returns the day to settle it on, or null when it does not fit any more.
 */
export async function setAside(worst: number, now = new Date()): Promise<string | null> {
  const today = indiaDate(now);
  if (worst > dailyStop()) return null;
  const done = await getDb()
    .insert(assistantSpend)
    .values({ day: today, nanoDollars: worst, calls: 1 })
    .onConflictDoUpdate({
      target: day,
      set: { nanoDollars: sql`${nanoDollars} + ${worst}::bigint`, calls: sql`${calls} + 1` },
      setWhere: sql`${nanoDollars} + ${worst}::bigint <= ${dailyStop()}::bigint`,
    })
    .returning({ day });
  return done.length === 1 ? today : null;
}

/** Replaces the amount set aside with the real cost. Not called for a call that broke: its cost is unknown, so the highest counts. */
export async function settle(onDay: string, worst: number, usage: Usage) {
  await getDb()
    .update(assistantSpend)
    .set({
      nanoDollars: sql`${nanoDollars} + ${usage.nanoDollars - worst}::bigint`,
      inputTokens: sql`${inputTokens} + ${usage.inputTokens}`,
      outputTokens: sql`${outputTokens} + ${usage.outputTokens}`,
    })
    .where(sql`${day} = ${onDay}`);
}

/** For the admin panel. */
export async function noteProblem(problem: Problem | "daily-stop", now = new Date()) {
  // Once a day in the security log, not for every question after it.
  if (problem === "daily-stop" && (await claimJob(`daily-stop-${indiaDate(now)}`, 86_400))) await record({ kind: "assistant-stop" });
  const row = { problem, problemAt: now };
  await getDb()
    .insert(assistantSpend)
    .values({ day: indiaDate(now), ...row })
    .onConflictDoUpdate({ target: day, set: row });
}

/** Nothing can be asked with less than this left: about the cost of one call. */
const SMALLEST_CALL = 1_500_000;

export async function moneyLeft(now = new Date()): Promise<boolean> {
  const [row] = await getDb().select().from(assistantSpend).where(sql`${day} = ${indiaDate(now)}`);
  return (row?.nanoDollars ?? 0) + SMALLEST_CALL <= dailyStop();
}

export async function recentSpend() {
  return {
    model: env().ASSISTANT_MODEL,
    keySet: env().ANTHROPIC_API_KEY !== undefined,
    dailyStopUsd: env().ASSISTANT_DAILY_USD,
    today: indiaDate(new Date()),
    days: await getDb().select().from(assistantSpend).orderBy(desc(day)).limit(7),
  };
}
