import { createHmac } from "node:crypto";
import { count, desc, gte, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { securityEvents } from "@/db/schema";
import { env } from "../env";
import { hitRateLimit } from "../rate-limit";
import { alertOwner } from "./alerts";

/** Everything the log knows, in the words the admin page uses. */
export const SECURITY_EVENTS = {
  "admin-sign-in": "Admin signed in",
  "second-step-failed": "Wrong admin code",
  "second-step-locked": "Admin codes locked after 5 wrong ones",
  "wrong-code": "Wrong sign-in code",
  "codes-too-often": "Sign-in codes asked for too often",
  "access-refused": "Refused: no right to be there",
  "cross-site": "Refused: sent from another website",
  "limit-hit": "Too many requests",
  "script-blocked": "Script blocked on a page",
  "assistant-stop": "Assistant reached its daily limit",
} as const;
export type SecurityEvent = keyof typeof SECURITY_EVENTS;

/** What someone does when they try to get in. Many of these at once are worth an email. */
const FAILURES: SecurityEvent[] = ["second-step-failed", "second-step-locked", "wrong-code", "codes-too-often", "access-refused", "cross-site", "limit-hit"];

export interface SecurityNote {
  kind: SecurityEvent;
  /** "user:" and an id, or "email:" and an address. Saved in hidden form only. */
  account?: string;
  address?: string;
  /** Never an email, code, token, question or network address. */
  detail?: Record<string, string | number>;
}

/** The same person or address always gets the same code, so a pattern can be seen without knowing who it is. */
export const hidden = (what: "account" | "address", value: string) =>
  createHmac("sha256", env().AUTH_SECRET).update(`security|${what}|${value}`).digest("base64url").slice(0, 22);

/** Someone who floods the site must not fill the database too. */
const PER_DAY = 1000;

/** Saves what happened, and emails the owner if it matters. A problem here never breaks the request it belongs to. */
export async function record({ kind, account, address, detail = {} }: SecurityNote): Promise<void> {
  try {
    if (!(await hitRateLimit({ name: `security-${kind}`, max: PER_DAY, windowSeconds: 86_400 }, "all")).allowed) return;
    // "local" means there was no address we can trust.
    const from = address && address !== "local" ? hidden("address", address) : null;
    await getDb().insert(securityEvents).values({ kind, detail, account: account ? hidden("account", account) : null, address: from });
    if (kind === "admin-sign-in" || kind === "second-step-locked") await alertOwner(kind);
    if (FAILURES.includes(kind) && (await sharpRise())) await alertOwner("failures-rise");
  } catch (error) {
    console.error("Security event not saved:", kind, error instanceof Error ? error.constructor.name : "unknown error");
  }
}

const inFailures = sql`${securityEvents.kind} in ${FAILURES}`;

/** At least 20 failures in the last hour, and more than five times the usual hour of the week before. */
async function sharpRise(): Promise<boolean> {
  const [{ hour, week }] = await getDb()
    .select({
      hour: sql<number>`count(*) filter (where ${securityEvents.at} > now() - interval '1 hour')`.mapWith(Number),
      week: sql<number>`count(*) filter (where ${securityEvents.at} <= now() - interval '1 hour')`.mapWith(Number),
    })
    .from(securityEvents)
    .where(sql`${inFailures} and ${securityEvents.at} > now() - interval '7 days 1 hour'`);
  return hour >= 20 && hour > (5 * week) / (7 * 24);
}

/** For the admin page: how often in the last day, week and month, and the newest entries. */
export async function securityOverview(limit = 200) {
  const since = (days: number) => sql<number>`count(*) filter (where ${securityEvents.at} > now() - make_interval(days => ${days}))`.mapWith(Number);
  const [counts, latest] = await Promise.all([
    getDb()
      .select({ kind: securityEvents.kind, day: since(1), week: since(7), month: count() })
      .from(securityEvents)
      .where(gte(securityEvents.at, sql`now() - interval '30 days'`))
      .groupBy(securityEvents.kind),
    getDb().select().from(securityEvents).orderBy(desc(securityEvents.at), desc(securityEvents.id)).limit(limit),
  ]);
  const of = (kind: string) => counts.find((c) => c.kind === kind) ?? { day: 0, week: 0, month: 0 };
  return { counts: Object.entries(SECURITY_EVENTS).map(([kind, label]) => ({ ...of(kind), kind, label })), latest };
}
