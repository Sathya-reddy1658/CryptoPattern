import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/journal/weekly-review/route";
import { getDb } from "@/db/client";
import { journalTrades, users } from "@/db/schema";
import { grantPro } from "@/server/billing/entitlements";
import { weeklyReview } from "@/server/journal/weekly-review";
import { captureEmails, createTestDatabase, get, signIn } from "./setup";

createTestDatabase();
let me: string;
let cookie: string;
let free: string;
beforeAll(async () => {
  const emails = captureEmails();
  free = await signIn(emails, "free@example.com");
  cookie = await signIn(emails, "pro@example.com");
  await grantPro("test", "pro@example.com", null);
  me = (await getDb().select().from(users).where(eq(users.email, "pro@example.com")))[0].id;
});
beforeEach(async () => void (await getDb().delete(journalTrades)));

/** Tuesday 29 December 2026, 10:00 in India. The last finished week is 21 to 27 December. */
const NOW = new Date("2026-12-29T10:00:00+05:30");
type Row = typeof journalTrades.$inferInsert;
const add = (closed: string, percent: number, more: Partial<Row> = {}) =>
  getDb().insert(journalTrades).values({
    ...{ userId: me, id: randomUUID(), market: "BTC", direction: "long", entry: "100", exit: String(100 + percent), stop: "95", mistakes: [], paper: false },
    openedAt: new Date(Date.parse(closed) - 3_600_000),
    closedAt: new Date(closed),
    ...more,
  });
const many = async (n: number, percent: number, more: Partial<Row> = {}) => {
  for (let i = 0; i < n; i++) await add("2026-12-22T12:00:00+05:30", percent, more);
};
const review = (day?: string) => weeklyReview(me, day, NOW);

it("is for PRO, and takes only real dates", async () => {
  expect((await GET(get("/api/journal/weekly-review"))).status).toBe(401);
  expect((await GET(get("/api/journal/weekly-review", free))).status).toBe(403);
  expect((await GET(get("/api/journal/weekly-review", cookie))).status).toBe(200);
  for (const week of ["2026-13-01", "2026-02-30", "x"]) expect((await GET(get(`/api/journal/weekly-review?week=${week}`, cookie))).status).toBe(400);
});

it("cuts weeks at midnight on Monday in India, by closing time, real trades only", async () => {
  await add("2026-12-20T23:59:59+05:30", 1);
  await add("2026-12-21T00:00:00+05:30", 2);
  await add("2026-12-27T23:59:59+05:30", 4);
  await add("2026-12-28T00:00:00+05:30", 8);
  await add("2026-12-22T00:00:00+05:30", 50, { paper: true });
  await getDb().insert(journalTrades).values({ userId: me, id: randomUUID(), market: "BTC", direction: "long", entry: "1", mistakes: [], paper: false, openedAt: new Date("2026-12-22T12:00:00+05:30") });
  const r = await review();
  expect(r.week).toEqual({ from: "2026-12-21", to: "2026-12-27", finished: true });
  expect(r.thisWeek).toMatchObject({ trades: 2, averageResult: 0.03 });
  expect(r.previousWeek).toMatchObject({ trades: 1, averageResult: 0.01 });
  expect(r.basis).toEqual({ from: "2026-09-29", to: "2026-12-27", trades: 3, needed: 10 });
  expect(r.findings).toBeNull();
  expect((await review("2026-12-31")).week).toEqual({ from: "2026-12-28", to: "2027-01-03", finished: false });
  expect(await review("2020-01-01")).toMatchObject({ thisWeek: null, previousWeek: null, findings: null });
});

describe("what to fix", () => {
  it("a stop comes first", async () => {
    await many(7, 3, { mistakes: ["moved-stop" as never] });
    await many(3, -5, { stop: null });
    expect((await review()).findings).toMatchObject({ fix: "use-a-stop", withoutStop: 3 });
  });
  it("then the mistake that lost the most together, not on average", async () => {
    await many(6, 3, { setup: "Flag" });
    await many(3, -2, { mistakes: ["moved-stop" as never] });
    await add("2026-12-22T12:00:00+05:30", -5, { mistakes: ["no-plan" as never] });
    const f = (await review()).findings!;
    expect(f).toMatchObject({ fix: "costliest-mistake", costliestMistake: { key: "moved-stop", trades: 3, totalResult: -0.06 }, worked: { key: "Flag", trades: 6 } });
  });
  it("then losses bigger than wins", async () => {
    await many(8, 1);
    await many(2, -4);
    expect((await review()).findings).toMatchObject({ fix: "losses-too-big", averageWin: 0.01, averageLoss: -0.04, costliestMistake: null, worked: null });
  });
  it("then fees, as a share of what the winners made before them", async () => {
    await many(10, 2, { amount: 1000, fees: 5 });
    expect((await review()).findings).toMatchObject({ fix: "fees-too-high", fees: 50, feesShare: 0.25 });
  });
  it("or nothing", async () => {
    await many(10, 5);
    expect((await review()).findings).toMatchObject({ fix: "keep-going", fees: null, feesShare: null, averageLoss: null });
  });
  it("a setup needs three trades, and must have made money", async () => {
    await many(2, 20, { setup: "lucky" });
    await many(3, -1, { setup: "bad" });
    await many(5, 2, { setup: "steady" });
    expect((await review()).findings!.worked).toMatchObject({ key: "steady", trades: 5 });
  });
});
