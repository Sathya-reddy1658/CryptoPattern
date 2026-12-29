import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as confirmPage, POST as confirm } from "@/app/api/account/delete/confirm/route";
import { POST as requestLink } from "@/app/api/account/delete/request/route";
import { GET as deletePage, POST as deleteNow } from "@/app/api/account/delete/route";
import { GET as exportRoute } from "@/app/api/account/export/route";
import { GET as cron } from "@/app/api/cron/cleanup/route";
import { GET as readProgress, POST as writeProgress } from "@/app/api/progress/route";
import { POST as joinWaitlist } from "@/app/api/waitlist/route";
import { getDb } from "@/db/client";
import {
  alertSettings,
  deletionTokens,
  entitlements,
  journalTrades,
  levelCompletions,
  plans,
  rateLimits,
  riskSettings,
  signalEmails,
  signalLog,
  users,
} from "@/db/schema";
import type { AccountExportResponse } from "@/lib/contracts";
import { activePlans } from "@/server/billing/entitlements";
import { billing } from "@/server/billing/provider";
import { getUser } from "@/server/session";
import { captureEmails, get, post, postForm, requestCode, signIn, SITE, createTestDatabase } from "./setup";

createTestDatabase();
let emails: string[];
beforeEach(() => {
  vi.restoreAllMocks();
  emails = captureEmails();
});

const SIGNAL = "00000000-0000-4000-8000-000000000001";

/** One row in each table of the PRO tools. */
async function fillProTables(userId: string) {
  const db = getDb();
  const time = new Date("2026-12-01T10:00:00Z");
  await db.insert(journalTrades).values({ userId, id: SIGNAL, market: "BTC/USDT", direction: "long", openedAt: time, entry: "100", note: "my note" });
  await db.insert(alertSettings).values({ userId, signalEmails: true, locale: "hinglish", enabledAt: time });
  await db.insert(signalLog).values({ sequence: 1, kind: "created", signalId: SIGNAL, payload: {} as never, createdAt: time, hash: "h" }).onConflictDoNothing();
  await db.insert(signalEmails).values({ userId, sequence: 1, attempts: 1, claimedAt: time, sentAt: time });
  await db.insert(riskSettings).values({ userId, accountSize: 50_000, riskPerTrade: 0.01, feesRate: 0.002, leverage: 3 });
  await db.insert(levelCompletions).values({ userId, level: 1, completedAt: time });
}

/** Fills every table that can hold something about a person. */
async function fullAccount(email: string) {
  const cookie = await signIn(emails, email);
  const { id } = (await getUser(new Headers({ cookie })))!;
  await writeProgress(post("/", { lessonSlug: "what-is-a-candle", locale: "hinglish", status: "completed" }, cookie));
  await joinWaitlist(post("/", { email, list: "app", locale: "en", consent: true }));
  await getDb().insert(entitlements).values({ userId: id, planKey: "free", source: "manual" });
  await fillProTables(id);
  await requestCode(emails, email);
  return { cookie, id };
}

/** Every row in every table that mentions the person, found by searching the whole database. */
async function traces(...needles: string[]) {
  const tables = await getDb().select({ name: sql<string>`tablename` }).from(sql`pg_tables`).where(sql`schemaname = 'public'`);
  const found: string[] = [];
  for (const { name } of tables)
    for (const needle of needles) {
      const rows = await getDb().select({ hit: sql`1` }).from(sql`${sql.identifier(name)} t`).where(sql`t::text like ${`%${needle}%`}`);
      if (rows.length) found.push(name);
    }
  return [...new Set(found)].sort();
}

describe("deletion", () => {
  it("removes every trace of a signed-in person and nobody else", async () => {
    const { cookie, id } = await fullAccount("gone@example.com");
    const other = await fullAccount("stays@example.com");
    const before = await traces(id, "gone@example.com");
    expect(before).toEqual(expect.arrayContaining(["users", "sessions", "consents", "lesson_progress", "streaks", "waitlist", "entitlements", "verifications", "journal_trades", "alert_settings", "signal_emails", "risk_settings", "level_completions"]));

    expect((await deleteNow(post("/", { confirm: false }, cookie))).status).toBe(400);
    expect((await deleteNow(post("/", { confirm: true }))).status).toBe(401);
    const response = await deleteNow(post("/", { confirm: true }, cookie));
    expect(await response.json()).toEqual({ deleted: true });

    expect(await traces(id, "gone@example.com")).toEqual([]);
    expect((await readProgress(get("/", cookie))).status).toBe(401);
    expect(await traces(other.id)).toEqual(expect.arrayContaining(["users", "sessions", "lesson_progress", "entitlements", "journal_trades", "signal_emails"]));
  });

  it("works from an emailed link without signing in", async () => {
    const { id } = await fullAccount("link@example.com");
    const page = await deletePage(get("/api/account/delete"));
    expect(await page.text()).toContain('action="/api/account/delete/request"');

    emails.length = 0;
    expect((await requestLink(postForm("/", { email: "Link@example.com" }))).status).toBe(200);
    await vi.waitFor(() => expect(emails).toHaveLength(1));
    const link = new URL(/http\S+/.exec(emails[0])![0]);
    expect(link.origin).toBe(SITE);
    const token = link.searchParams.get("token")!;
    expect(JSON.stringify(await getDb().select().from(deletionTokens))).not.toContain(token);

    // An email scanner opening the link must not delete anything.
    expect(await (await confirmPage(get(link.pathname + link.search))).text()).toContain("Yes, delete my account");
    expect(await getDb().$count(users, eq(users.id, id))).toBe(1);

    expect((await confirm(postForm("/", { token }, "", "https://evil.test"))).status).toBe(403);
    expect((await confirm(postForm("/", { token }))).status).toBe(200);
    expect(await traces(id, "link@example.com")).toEqual([]);
    expect((await confirm(postForm("/", { token }))).status).toBe(400);
  });

  it("gives the same answer for an unknown email, and refuses an expired link", async () => {
    await fullAccount("late@example.com");
    const known = await (await requestLink(postForm("/", { email: "late@example.com" }))).text();
    await vi.waitFor(() => expect(emails.at(-1)).toContain("/confirm?token="));
    const count = emails.length;
    expect(await (await requestLink(postForm("/", { email: "nobody@example.com" }))).text()).toBe(known);
    const token = /token=(\S+)/.exec(emails.at(-1)!)![1];
    await getDb().update(deletionTokens).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await confirm(postForm("/", { token }))).status).toBe(400);
    expect(emails).toHaveLength(count);
    expect(await getDb().$count(users, eq(users.email, "late@example.com"))).toBe(1);
  });
});

describe("export", () => {
  it("contains everything held", async () => {
    const { cookie } = await fullAccount("export@example.com");
    expect((await exportRoute(get("/"))).status).toBe(401);
    const data = (await (await exportRoute(get("/", cookie))).json()) as AccountExportResponse;
    expect(data.account).toMatchObject({ email: "export@example.com", signInMethods: ["email"] });
    expect(data.progress.lessons).toHaveLength(1);
    expect(data.waitlists).toMatchObject([{ list: "app" }]);
    expect(data.consents.map((c) => c.kind).sort()).toEqual(["age_18_plus", "privacy_policy"]);
    expect(data.plans).toHaveLength(1);
    expect(data.journal).toMatchObject([{ market: "BTC/USDT", note: "my note", paper: false, result: null }]);
    expect(data.alerts).toEqual({ signalEmails: true, locale: "hinglish" });
    expect(data.signalEmails).toEqual([{ signalId: SIGNAL, event: "created", sentAt: "2026-12-01T10:00:00.000Z" }]);
    expect(data.riskSettings).toEqual({ accountSize: 50_000, riskPerTrade: 0.01, feesRate: 0.002, leverage: 3 });
    // Whose data it is must not leak an internal id.
    expect(JSON.stringify(data)).not.toContain("userId");
  });
});

describe("progress", () => {
  it("needs an account", async () => {
    expect((await readProgress(get("/"))).status).toBe(401);
    expect((await writeProgress(post("/", { lessonSlug: "a", locale: "en", status: "started" }))).status).toBe(401);
  });

  it("saves lessons, never undoes a finished one, and counts one streak day", async () => {
    const cookie = await signIn(emails, "learner@example.com");
    const save = async (status: string) =>
      (await writeProgress(post("/", { lessonSlug: "stop-loss", locale: "en", status }, cookie))).json();
    expect((await save("started")).streak.currentDays).toBe(0);
    await Promise.all([save("completed"), save("completed")]);
    const last = await save("started");
    expect(last.lessons).toMatchObject([{ lessonSlug: "stop-loss", status: "completed" }]);
    expect(last.streak).toMatchObject({ currentDays: 1, longestDays: 1, freezeDaysLeft: 2 });
  });

  it("refuses bad input", async () => {
    const cookie = await signIn(emails, "bad@example.com");
    for (const lessonSlug of ["../etc", "A B", "", "a".repeat(200)])
      expect((await writeProgress(post("/", { lessonSlug, locale: "en", status: "started" }, cookie))).status).toBe(400);
    expect((await writeProgress(post("/", { lessonSlug: "a".repeat(40_000), locale: "en", status: "started" }, cookie))).status).toBe(413);
  });
});

describe("plans", () => {
  it("gives everyone the free plan, honours dates, and takes no payments", async () => {
    const { id } = (await getUser(new Headers({ cookie: await signIn(emails, "plan@example.com") })))!;
    expect(await activePlans(id)).toEqual(["free"]);
    await getDb().insert(plans).values([{ key: "old", name: "Old" }, { key: "now", name: "Now" }]);
    const past = new Date(Date.now() - 1000);
    await getDb().insert(entitlements).values([
      { userId: id, planKey: "old", source: "manual", startsAt: new Date(0), endsAt: past },
      { userId: id, planKey: "now", source: "manual", startsAt: past },
    ]);
    expect(await activePlans(id)).toEqual(["free", "now"]);
    await expect(billing.startCheckout({ userId: id, planKey: "now" })).rejects.toThrow("not available");
  });
});

describe("daily clean-up", () => {
  it("needs the secret and removes only expired data", async () => {
    await getDb().insert(rateLimits).values({ key: "expired", count: 1, expiresAt: new Date(0) });
    const usersBefore = await getDb().$count(users);
    const emailsBefore = await getDb().$count(signalEmails);
    expect(emailsBefore).toBeGreaterThan(0);
    await getDb().update(signalEmails).set({ claimedAt: new Date(Date.now() - 31 * 86_400_000) });
    await getDb().insert(signalEmails).select(getDb().select({ userId: users.id, sequence: sql<number>`2`.as("sequence"), attempts: sql<number>`1`.as("attempts"), claimedAt: sql<Date>`now()`.as("claimed_at"), sentAt: sql<Date>`now()`.as("sent_at") }).from(users).limit(1));
    expect((await cron(get("/"))).status).toBe(404);
    const run = await cron(new Request(SITE, { headers: { authorization: "Bearer test-cron-secret-test-cron-secret" } }));
    expect(run.status).toBe(200);
    expect(await getDb().$count(rateLimits, eq(rateLimits.key, "expired"))).toBe(0);
    expect(await getDb().$count(users)).toBe(usersBefore);
    expect((await getDb().select().from(signalEmails)).map((e) => e.sequence)).toEqual([2]);
  });
});
