import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as confirmPage, POST as confirm } from "@/app/api/account/delete/confirm/route";
import { POST as requestLink } from "@/app/api/account/delete/request/route";
import { GET as deletePage, POST as deleteNow } from "@/app/api/account/delete/route";
import { GET as exportRoute } from "@/app/api/account/export/route";
import { GET as cron } from "@/app/api/cron/cleanup/route";
import { GET as readProgress, POST as writeProgress } from "@/app/api/progress/route";
import { POST as quiz } from "@/app/api/quiz/result/route";
import { getDb } from "@/db/client";
import { deletionTokens, entitlements, gameRounds, gameScores, plans, rateLimits, users } from "@/db/schema";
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

/** Fills every table that can hold something about a person. */
async function fullAccount(email: string) {
  const cookie = await signIn(emails, email);
  const { id } = (await getUser(new Headers({ cookie })))!;
  await writeProgress(post("/", { lessonSlug: "what-is-a-candle", locale: "hinglish", status: "completed" }, cookie));
  await quiz(post("/", { quizId: "level", outcome: "beginner", answers: { q1: "a" } }, cookie));
  const round = { userId: id, symbol: "BTCUSDT", interval: "1d" as const, startTime: 0, visibleCount: 60, hiddenCount: 5, answer: "up" as const, chanceRate: 0.5, answerBy: new Date() };
  await getDb().insert(gameRounds).values([round, { ...round, answeredAt: new Date(), guess: "up", correct: true }]);
  await getDb().insert(gameScores).values({ userId: id, played: 1, correct: 1, currentStreak: 1, bestStreak: 1, expectedByChance: 0.5 });
  await getDb().insert(entitlements).values({ userId: id, planKey: "free", source: "manual" });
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
    expect(before).toEqual(expect.arrayContaining(["users", "sessions", "consents", "lesson_progress", "streaks", "quiz_results", "game_rounds", "game_scores", "entitlements", "verifications"]));

    expect((await deleteNow(post("/", { confirm: false }, cookie))).status).toBe(400);
    expect((await deleteNow(post("/", { confirm: true }))).status).toBe(401);
    const response = await deleteNow(post("/", { confirm: true }, cookie));
    expect(await response.json()).toEqual({ deleted: true });

    expect(await traces(id, "gone@example.com")).toEqual([]);
    expect((await readProgress(get("/", cookie))).status).toBe(401);
    expect(await traces(other.id)).toEqual(expect.arrayContaining(["users", "sessions", "lesson_progress", "game_scores"]));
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
  it("contains everything held, without spoiling an open round", async () => {
    const { cookie } = await fullAccount("export@example.com");
    expect((await exportRoute(get("/"))).status).toBe(401);
    const data = (await (await exportRoute(get("/", cookie))).json()) as AccountExportResponse;
    expect(data.account).toMatchObject({ email: "export@example.com", signInMethods: ["email"] });
    expect(data.progress.lessons).toHaveLength(1);
    expect(data.quizResults[0]).toMatchObject({ quizId: "level", answers: { q1: "a" } });
    expect(data.gameRounds.map((r) => r.symbol).sort()).toEqual(["BTCUSDT", null]);
    expect(data.gameTotals.played).toBe(1);
    expect(data.consents.map((c) => c.kind).sort()).toEqual(["age_18_plus", "privacy_policy"]);
    expect(data.plans).toHaveLength(1);
  });
});

describe("progress and quiz", () => {
  it("needs an account to save, but a quiz without one still works", async () => {
    expect((await readProgress(get("/"))).status).toBe(401);
    expect((await writeProgress(post("/", { lessonSlug: "a", locale: "en", status: "started" }))).status).toBe(401);
    expect(await (await quiz(post("/", { quizId: "level", outcome: "x", answers: {} }))).json()).toEqual({ saved: false });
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
    const answers = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`q${i}`, "a"]));
    expect((await quiz(post("/", { quizId: "q", outcome: "x", answers }, cookie))).status).toBe(400);
    expect((await quiz(post("/", { quizId: "q", outcome: "x", answers: { q: "a".repeat(40_000) } }, cookie))).status).toBe(413);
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
    const [old] = await getDb().insert(gameRounds).values({ userId: null, symbol: "BTCUSDT", interval: "1d", startTime: 0, visibleCount: 60, hiddenCount: 5, answer: "up", chanceRate: 0.5, answerBy: new Date(0), createdAt: new Date(0) }).returning();
    const usersBefore = await getDb().$count(users);
    expect((await cron(get("/"))).status).toBe(404);
    const run = await cron(new Request(SITE, { headers: { authorization: "Bearer test-cron-secret-test-cron-secret" } }));
    expect(run.status).toBe(200);
    expect(await getDb().$count(rateLimits, eq(rateLimits.key, "expired"))).toBe(0);
    expect(await getDb().$count(gameRounds, eq(gameRounds.id, old.id))).toBe(0);
    expect(await getDb().$count(users)).toBe(usersBefore);
  });
});
