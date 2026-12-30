import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as removeTrade, PUT as putTrade } from "@/app/api/journal/[id]/route";
import { GET as csvRoute } from "@/app/api/journal/export/route";
import { GET as listRoute } from "@/app/api/journal/route";
import { GET as statsRoute } from "@/app/api/journal/stats/route";
import { GET as lessonRoute } from "@/app/api/lessons/pro/[slug]/route";
import { GET as planRoute } from "@/app/api/plan/route";
import { GET as readProgress, POST as writeProgress } from "@/app/api/progress/route";
import { GET as readRisk, POST as writeRisk } from "@/app/api/risk-settings/route";
import { getDb } from "@/db/client";
import { journalTrades, levelCompletions, proLessons, rateLimits, users } from "@/db/schema";
import type { ApiError, JournalResponse, JournalStatsResponse, JournalTradeInput, JournalTradeResponse, ProgressResponse } from "@/lib/contracts";
import { endPro, grantPro } from "@/server/billing/entitlements";
import { importProLessons } from "@/server/lessons/import";
import { captureEmails, createTestDatabase, get, post, send, signIn, signInAdmin } from "./setup";

vi.mock("@/server/course", () => ({
  courseLevels: async () => [
    { level: 1, lessons: ["one", "two"] },
    { level: 2, lessons: ["three"] },
  ],
}));

createTestDatabase();
let emails: string[];
let free: string;
let pro: string;
let admin: string;
beforeAll(async () => {
  emails = captureEmails();
  free = await signIn(emails, "free@example.com");
  pro = await signIn(emails, "pro@example.com");
  await grantPro("test", "pro@example.com", null);
  admin = (await signInAdmin(emails)).cookie;
});
beforeEach(async () => {
  await getDb().delete(rateLimits);
});
const idOf = async (email: string) => (await getDb().select().from(users).where(eq(users.email, email)))[0].id;
const codeOf = async (r: Response) => [r.status, ((await r.json()) as ApiError).error.code];

describe("PRO lessons", () => {
  const SECRET = "SECRET-LESSON-TEXT";
  const file = (slug: string, locale: string, change: Record<string, string> = {}, body = `${SECRET} ${locale}`) => {
    const head = { title: '"The \\"real\\" cost: funding"', slug: `"${slug}"`, locale: `"${locale}"`, access: '"pro"', ...change };
    return `---\n${Object.entries(head).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n${body}\n`;
  };
  const folder = (files: Record<string, string>) => {
    const root = mkdtempSync(path.join(tmpdir(), "cp-pro-"));
    for (const locale of ["en", "hinglish"]) mkdirSync(path.join(root, locale));
    for (const [name, text] of Object.entries(files)) writeFileSync(path.join(root, name), text);
    return root;
  };
  const importing = async (files: Record<string, string>) => {
    const root = folder(files);
    try {
      return await importProLessons(root);
    } finally {
      rmSync(root, { recursive: true });
    }
  };
  const read = (cookie = "", slug = "open-interest", locale = "en") =>
    lessonRoute(get(`/api/lessons/pro/${slug}?locale=${locale}`, cookie), { params: Promise.resolve({ slug }) });

  it("imports both languages, and changes nothing if one file is wrong", async () => {
    const good = { "en/open-interest.mdx": file("open-interest", "en"), "hinglish/open-interest.mdx": file("open-interest", "hinglish") };
    expect(await importing(good)).toEqual({ imported: 2, notInFolder: [] });
    const wrong: [Record<string, string>, RegExp][] = [
      [{ "en/a.mdx": file("a", "en") }, /other language is missing/],
      [{ "en/a.mdx": file("a", "en", { access: '"free"' }), "hinglish/a.mdx": file("a", "hinglish") }, /access is not/],
      [{ "en/a.mdx": file("b", "en"), "hinglish/a.mdx": file("a", "hinglish") }, /slug does not match/],
      [{ "en/a.mdx": file("a", "hinglish"), "hinglish/a.mdx": file("a", "hinglish") }, /locale does not match/],
      [{ "en/a.mdx": file("a", "en", {}, ""), "hinglish/a.mdx": file("a", "hinglish") }, /no lesson text/],
      [{}, /no .mdx files/],
    ];
    for (const [files, message] of wrong) await expect(importing(files)).rejects.toThrow(message);
    expect(await getDb().$count(proLessons)).toBe(2);
    const changed = { "en/x.mdx": file("x", "en"), "hinglish/x.mdx": file("x", "hinglish") };
    expect((await importing(changed)).notInFolder).toHaveLength(2);
  });

  it("gives the text to PRO and to a verified admin only", async () => {
    for (const cookie of [pro, admin]) {
      const response = await read(cookie);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toMatchObject({ slug: "open-interest", title: 'The "real" cost: funding', body: `${SECRET} en` });
    }
    expect((await (await read(pro, "open-interest", "hinglish")).json()).body).toBe(`${SECRET} hinglish`);

    for (const cookie of ["", free, "better-auth.session_token=made-up"]) {
      const response = await read(cookie);
      const text = await response.text();
      expect(response.status).toBe(cookie === free ? 403 : 401);
      expect(text).not.toContain(SECRET);
      expect(text).not.toContain("funding");
    }
    // A free account learns nothing about which lessons exist.
    expect(await codeOf(await read(free, "nothing-here"))).toEqual([403, "PRO_REQUIRED"]);
    expect(await codeOf(await read(pro, "nothing-here"))).toEqual([404, "NOT_FOUND"]);
    expect((await read(pro, "open-interest", "fr")).status).toBe(400);
  });

  it("closes again the moment PRO ends", async () => {
    const cookie = await signIn(emails, "ended@example.com");
    await grantPro("test", "ended@example.com", 30);
    expect((await read(cookie)).status).toBe(200);
    await endPro("test", await idOf("ended@example.com"));
    expect(await codeOf(await read(cookie))).toEqual([403, "PRO_REQUIRED"]);
  });
});

const TRADE: JournalTradeInput = {
  market: "btc/usdt",
  direction: "long",
  openedAt: "2026-12-07T04:00:00.000Z",
  closedAt: "2026-12-07T08:00:00.000Z",
  entry: "100",
  exit: "110",
  stop: "95",
  amount: 10_000,
  fees: 20,
  setup: " Bull flag ",
  mistakes: ["too-big", "too-big"],
  note: "",
  signalId: null,
};
const save = (cookie: string, change: object = {}, id: string = randomUUID()) =>
  putTrade(send("PUT", `/api/journal/${id}`, { ...TRADE, ...change }, cookie), { params: Promise.resolve({ id }) });
const remove = (cookie: string, id: string) =>
  removeTrade(send("DELETE", `/api/journal/${id}`, undefined, cookie), { params: Promise.resolve({ id }) });
const list = async (cookie: string, query = "") => (await (await listRoute(get(`/api/journal${query}`, cookie))).json()) as JournalResponse;

describe("journal", () => {
  it("works out the result, and cleans what was typed", async () => {
    const { trade } = (await (await save(pro)).json()) as JournalTradeResponse;
    expect(trade).toMatchObject({ market: "BTC/USDT", setup: "Bull flag", mistakes: ["too-big"], note: null, paper: false });
    // +10%, minus ₹20 of ₹10,000. The stop was 5% away.
    expect(trade).toMatchObject({ result: 0.098, resultAmount: 980, resultR: 1.96 });
    const other = async (change: object) => ((await (await save(pro, change)).json()) as JournalTradeResponse).trade;
    expect(await other({ direction: "short", stop: "105" })).toMatchObject({ result: -0.102, resultAmount: -1020, resultR: -2.04 });
    expect(await other({ amount: null, fees: null, stop: null })).toMatchObject({ result: 0.1, resultAmount: null, resultR: null });
    // A stop already moved past the entry has no risk left to compare with.
    expect(await other({ stop: "101" })).toMatchObject({ resultR: null });
    expect(await other({ closedAt: null, exit: null })).toMatchObject({ result: null, resultAmount: null, resultR: null });
  });

  it("refuses bad input", async () => {
    const bad = [
      { exit: null },
      { closedAt: null },
      { closedAt: "2026-12-06T00:00:00Z" },
      { openedAt: "yesterday" },
      { openedAt: "2099-01-01T00:00:00Z", closedAt: null, exit: null },
      { entry: "0" },
      { entry: "-5" },
      { entry: "1e5" },
      { amount: -1 },
      { amount: null },
      { market: "<b>" },
      { mistakes: ["bad-luck"] },
      { note: "x".repeat(2001) },
      { signalId: "7" },
      { paper: "yes" },
    ];
    for (const change of bad) expect((await save(pro, change)).status, JSON.stringify(change)).toBe(400);
    expect((await save(pro, {}, "not-an-id")).status).toBe(400);
    expect((await save("")).status).toBe(401);
    const id = randomUUID();
    const foreign = putTrade(send("PUT", "/", TRADE, pro, "https://evil.test"), { params: Promise.resolve({ id }) });
    expect((await foreign).status).toBe(403);
  });

  it("holds exactly 20 trades free, even when many are sent at once", async () => {
    const cookie = await signIn(emails, "twenty@example.com");
    const ids = Array.from({ length: 26 }, () => randomUUID());
    const statuses = await Promise.all(ids.map(async (id) => (await save(cookie, {}, id)).status));
    expect(statuses.filter((s) => s === 200)).toHaveLength(20);
    expect(statuses.filter((s) => s === 409)).toHaveLength(6);
    expect(await list(cookie)).toMatchObject({ total: 20, limit: 20, canAdd: false });

    // Paper trades have their own places, and cannot be used to smuggle in a real one.
    const practice = randomUUID();
    expect((await save(cookie, { paper: true }, practice)).status).toBe(200);
    expect(await list(cookie)).toMatchObject({ total: 20, canAdd: false, paper: { total: 1, limit: 200, canAdd: true } });
    expect(await codeOf(await save(cookie, { paper: false }, practice))).toEqual([409, "LIMIT_REACHED"]);

    // Full does not mean frozen.
    // All were opened at the same moment, so the practice trade can come first in the list.
    const { id } = (await list(cookie)).trades.find((t: { paper: boolean }) => !t.paper)!;
    expect((await save(cookie, { note: "changed" }, id)).status).toBe(200);
    expect((await remove(cookie, id)).status).toBe(200);
    expect((await list(cookie)).canAdd).toBe(true);
    expect((await save(cookie)).status).toBe(200);
  });

  it("holds 200 paper trades, with PRO too", async () => {
    const cookie = await signIn(emails, "paper@example.com");
    await grantPro("test", "paper@example.com", null);
    const userId = await idOf("paper@example.com");
    await getDb().insert(journalTrades).values(
      Array.from({ length: 199 }, () => ({ userId, id: randomUUID(), market: "ETH/USDT", direction: "long" as const, entry: "1", openedAt: new Date(0), paper: true })),
    );
    expect((await save(cookie, { paper: true })).status).toBe(200);
    expect(await codeOf(await save(cookie, { paper: true }))).toEqual([409, "LIMIT_REACHED"]);
    const real = randomUUID();
    expect((await save(cookie, {}, real)).status).toBe(200);
    expect(await codeOf(await save(cookie, { paper: true }, real))).toEqual([409, "LIMIT_REACHED"]);
    expect(await list(cookie)).toMatchObject({ total: 1, limit: null, canAdd: true, paper: { total: 200, canAdd: false } });
  });

  it("saves a double tap once, and keeps everything after PRO ends", async () => {
    const cookie = await signIn(emails, "lapsed@example.com");
    await grantPro("test", "lapsed@example.com", 30);
    const id = randomUUID();
    await Promise.all([save(cookie, {}, id), save(cookie, {}, id.toUpperCase())]);
    expect(await list(cookie)).toMatchObject({ total: 1, limit: null, canAdd: true });
    const userId = await idOf("lapsed@example.com");
    await getDb().insert(journalTrades).values(
      Array.from({ length: 59 }, (_, i) => ({
        userId, id: randomUUID(), market: "ETH/USDT", direction: "long" as const, entry: "1",
        // Several with the same time, to try the page border.
        openedAt: new Date(Date.UTC(2026, 10, 1 + Math.floor(i / 7))),
      })),
    );
    await endPro("test", userId);

    const first = await list(cookie);
    expect(first).toMatchObject({ total: 60, limit: 20, canAdd: false });
    const second = await list(cookie, `?cursor=${first.nextCursor}`);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.trades, ...second.trades].map((t) => t.id)).size).toBe(60);
    expect((await save(cookie)).status).toBe(409);
    expect((await save(cookie, { note: "still mine" }, id)).status).toBe(200);
    expect((await (await csvRoute(get("/", cookie))).text()).split("\r\n")).toHaveLength(61);
    expect(await codeOf(await statsRoute(get("/", cookie)))).toEqual([403, "PRO_REQUIRED"]);
  });

  it("keeps people apart, even with the same id", async () => {
    const id = randomUUID();
    await save(pro, { note: "private words" }, id);
    await save(free, { note: "someone else" }, id);
    await remove(free, id);
    const mine = (await list(pro)).trades.find((t) => t.id === id);
    expect(mine?.note).toBe("private words");
    expect(JSON.stringify(await list(free))).not.toContain("private words");
    expect((await listRoute(get("/"))).status).toBe(401);
    expect((await listRoute(get("/?cursor=1_x", pro))).status).toBe(400);
  });

  it("adds up statistics, and never mixes paper with real trades", async () => {
    const cookie = await signIn(emails, "stats@example.com");
    await grantPro("test", "stats@example.com", null);
    const stats = async (query = "") => (await (await statsRoute(get(`/${query}`, cookie))).json()) as JournalStatsResponse;
    expect(await stats()).toEqual({ all: null, bySetup: [], byMistake: [], byWeekday: [], byHour: [] });
    const flat = { fees: null, mistakes: [] };
    await save(cookie, { ...flat, setup: "Bull flag" });
    // Sunday 20:00 UTC is Monday 01:30 in India.
    await save(cookie, { ...flat, setup: "bull flag", exit: "90", mistakes: ["no-plan", "no-stop"], openedAt: "2026-12-06T20:00:00Z" });
    await save(cookie, { ...flat, setup: null, amount: null, stop: null, openedAt: "2026-12-05T04:00:00Z" });
    await save(cookie, { ...flat, closedAt: null, exit: null });
    await save(cookie, { ...flat, exit: "500", paper: true });

    const real = await stats();
    expect(real.all).toEqual({ key: null, trades: 3, wins: 2, averageResult: 0.033333, totalAmount: 0, averageR: 0 });
    expect(real.bySetup.map((g) => [g.key?.toLowerCase() ?? null, g.trades, g.wins])).toEqual([["bull flag", 2, 1], [null, 1, 1]]);
    expect(real.byMistake.map((g) => [g.key, g.trades])).toEqual([[null, 2], ["no-plan", 1], ["no-stop", 1]]);
    expect(real.byWeekday.map((g) => [g.key, g.trades])).toEqual([["0", 2], ["5", 1]]);
    expect(real.byHour.map((g) => [g.key, g.trades])).toEqual([["0", 1], ["8", 2]]);
    expect((await stats("?paper=true")).all).toMatchObject({ trades: 1, averageResult: 4 });
    expect((await list(cookie, "?paper=true")).trades).toHaveLength(1);
    expect((await list(cookie, "?paper=false")).trades).toHaveLength(4);
  });

  it("exports a file whose cells cannot run as formulas", async () => {
    const cookie = await signIn(emails, "csv@example.com");
    await save(cookie, { note: '=HYPERLINK("http://evil.test")', direction: "short" });
    const response = await csvRoute(get("/", cookie));
    expect(response.headers.get("cache-control")).toBe("no-store");
    const text = await response.text();
    expect(text).toContain(`"'=HYPERLINK(""http://evil.test"")"`);
    expect(text).toContain('"-10.20","-1020"');
    expect((await csvRoute(get("/"))).status).toBe(401);
  });
});

describe("risk settings", () => {
  const settings = { accountSize: 50_000, riskPerTrade: 0.01, feesRate: 0.002, leverage: 5 };
  const write = (cookie: string, body: object) => writeRisk(post("/", body, cookie));
  const read = async (cookie: string) => (await readRisk(get("/", cookie))).json();

  it("are saved with PRO only, hidden after it ends, and can always be removed", async () => {
    const cookie = await signIn(emails, "risk@example.com");
    expect(await read(cookie)).toEqual({ available: false, settings: null });
    expect(await codeOf(await write(cookie, { settings }))).toEqual([403, "PRO_REQUIRED"]);
    await grantPro("test", "risk@example.com", 30);
    await write(cookie, { settings: { ...settings, leverage: 2 } });
    expect(await (await write(cookie, { settings })).json()).toEqual({ available: true, settings });
    for (const bad of [{ accountSize: 0 }, { riskPerTrade: 2 }, { leverage: 1.5 }, { feesRate: -1 }])
      expect((await write(cookie, { settings: { ...settings, ...bad } })).status).toBe(400);
    await endPro("test", await idOf("risk@example.com"));
    expect(await read(cookie)).toEqual({ available: false, settings: null });
    await grantPro("test", "risk@example.com", 30);
    expect(await read(cookie)).toEqual({ available: true, settings });
    await endPro("test", await idOf("risk@example.com"));
    expect((await write(cookie, { settings: null })).status).toBe(200);
    await grantPro("test", "risk@example.com", 30);
    expect(await read(cookie)).toEqual({ available: true, settings: null });
    expect((await readRisk(get("/"))).status).toBe(401);
  });
});

describe("plan", () => {
  it("shows the confirmed price and the free limits", async () => {
    const body = await (await planRoute(get("/"))).json();
    expect(body).toMatchObject({
      price: { currency: "INR", monthly: 499, yearly: 3999, yearlySaving: 1989 },
      paymentsOpen: false,
      free: { journalTrades: 20, paperJournalTrades: 200, openSignals: 2, breakdowns: 1 },
      assistant: { guest: 3, free: 5, pro: 50 },
    });
    expect(body.price.yearlySavingRate).toBeCloseTo(0.332, 3);
  });
});

describe("levels", () => {
  it("are finished once, by the last lesson, and stay finished", async () => {
    const cookie = await signIn(emails, "level@example.com");
    const done = async (lessonSlug: string, status = "completed") =>
      ((await (await writeProgress(post("/", { lessonSlug, locale: "en", status }, cookie))).json()) as ProgressResponse).levels!;
    expect((await done("one"))[0]).toEqual({ level: 1, completedLessons: 1, totalLessons: 2, completedAt: null });
    expect((await done("two", "started"))[0].completedAt).toBeNull();
    const [level, next] = await done("two");
    expect(level).toMatchObject({ completedLessons: 2, completedAt: expect.any(String) });
    expect(next).toEqual({ level: 2, completedLessons: 0, totalLessons: 1, completedAt: null });
    await getDb().update(levelCompletions).set({ completedAt: new Date("2026-01-01T00:00:00Z") });
    expect((await done("one"))[0].completedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(((await (await readProgress(get("/", cookie))).json()) as ProgressResponse).levels![0].completedAt).toBe("2026-01-01T00:00:00.000Z");
  });
});
