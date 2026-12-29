import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as flagRoute } from "@/app/api/admin/flags/route";
import { POST as closeRoute } from "@/app/api/admin/signals/close/route";
import { POST as openRoute } from "@/app/api/admin/signals/open/route";
import { GET as publicSignals } from "@/app/api/signals/route";
import { getDb } from "@/db/client";
import { auditLog, signalLog } from "@/db/schema";
import type { ClosedSignal, SignalsResponse } from "@/lib/contracts";
import { verifyChain } from "@/server/signals/hash";
import { percentToFraction } from "@/server/signals/input";
import { checkLog, openSignal, readLog } from "@/server/signals/log";
import { resultAfterFees } from "@/server/signals/result";
import { captureEmails, get, postForm, signIn, signInAdmin, createTestDatabase } from "./setup";

createTestDatabase();
const good = {
  symbol: "btcusdt",
  direction: "long",
  entry: "60000.50",
  stop: "58000",
  targets: "62000, 64000",
  reason: "Test reason for this call",
  confirm: "yes",
};
let admin: string;
let user: string;
beforeAll(async () => {
  const emails = captureEmails();
  admin = (await signInAdmin(emails)).cookie;
  user = await signIn(emails, "user@example.com");
});

describe("result after fees", () => {
  it.each([
    ["long", "100", "110", "0.0015", "0.098500"],
    ["long", "100", "100", "0.0015", "-0.001500"],
    ["short", "100", "110", "0", "-0.100000"],
    ["short", "0.00001234", "0.00001111", "0.001", "0.098676"],
    ["long", "3", "4", "0", "0.333333"],
    ["long", "100", "100", "0", "0.000000"],
  ] as const)("%s %s to %s with fees %s is %s", (direction, entry, exit, fees, expected) => {
    expect(resultAfterFees(direction, entry, exit, fees)).toBe(expected);
  });
  it("turns a percentage into a fraction", () => {
    expect(["0.15", "0", "12.5", "10", "0.0001"].map(percentToFraction)).toEqual(["0.0015", "0", "0.125", "0.1", "0.000001"]);
  });
});

describe("who may write", () => {
  it("only an admin with the second step, from our own site", async () => {
    const statuses = async (cookie: string, origin?: string) =>
      Promise.all([
        openRoute(postForm("/", good, cookie, origin)),
        closeRoute(postForm("/", {}, cookie, origin)),
        flagRoute(postForm("/", { key: "public_signals", enabled: "true", confirm: "public_signals" }, cookie, origin)),
      ]).then((rs) => rs.map((r) => r.status));
    expect(await statuses("")).toEqual([401, 401, 401]);
    expect(await statuses(user)).toEqual([403, 403, 403]);
    expect(await statuses(admin, "https://evil.test")).toEqual([403, 403, 403]);
    expect(await readLog()).toEqual([]);
  });
});

describe("input checks", () => {
  it.each([
    [{ stop: "61000" }, "stop"],
    [{ direction: "short" }, "stop"],
    [{ targets: "64000,62000" }, "targets"],
    [{ targets: "" }, "targets"],
    [{ entry: "1e5" }, "entry"],
    [{ entry: "0" }, "entry"],
    [{ reason: "short" }, "reason"],
    [{ confirm: "" }, "confirm"],
    [{ symbol: "BTC/USDT" }, "symbol"],
  ])("refuses %j", async (change, field) => {
    const response = await openRoute(postForm("/", { ...good, ...change }, admin));
    expect(response.status).toBe(400);
    expect(await response.text()).toContain(`${field}`);
  });
});

describe("the log", () => {
  it("records opens and closes as one chain and keeps the audit log in step", async () => {
    expect((await openRoute(postForm("/", good, admin))).status).toBe(303);
    expect((await openRoute(postForm("/", { ...good, symbol: "ETHUSDT", direction: "short", entry: "3000", stop: "3100", targets: "2800" }, admin))).status).toBe(303);
    const [first] = await readLog();
    const close = { signalId: first.signalId, exit: "58000", feesPercent: "0.15", note: "", confirm: "yes" };
    expect((await closeRoute(postForm("/", close, admin))).status).toBe(303);
    expect((await closeRoute(postForm("/", close, admin))).status).toBe(409);

    const log = await readLog();
    expect(log.map((e) => [e.sequence, e.kind])).toEqual([[1, "open"], [2, "open"], [3, "close"]]);
    expect(log[0].payload).toMatchObject({ symbol: "BTCUSDT", entry: "60000.5", targets: ["62000", "64000"] });
    expect(await checkLog()).toMatchObject({ ok: true, entries: 3, headHash: log[2].hash });
    const actions = (await getDb().select().from(auditLog)).map((a) => a.action);
    expect(actions.filter((a) => a.startsWith("signal."))).toEqual(["signal.open", "signal.open", "signal.close"]);
  });

  it("keeps the chain unbroken when many calls are saved at once", async () => {
    const payload = { symbol: "SOLUSDT", direction: "long" as const, entry: "100", stop: "90", targets: ["120"], reason: "parallel test" };
    await Promise.all(Array.from({ length: 12 }, () => openSignal("test", payload)));
    expect(await checkLog()).toMatchObject({ ok: true, entries: 15 });
  });

  it("detects every kind of change", async () => {
    const log = await readLog();
    const change = (i: number, edit: object) => verifyChain(log.map((e, n) => (n === i ? { ...e, ...edit } : e)));
    expect(change(0, { payload: { ...log[0].payload, stop: "50000" } })).toMatchObject({ ok: false, brokenAt: 1 });
    expect(change(4, { createdAt: new Date(0) })).toMatchObject({ ok: false, brokenAt: 5 });
    expect(change(4, { hash: "0".repeat(64) })).toMatchObject({ ok: false, brokenAt: 5 });
    expect(verifyChain(log.filter((_, n) => n !== 6))).toMatchObject({ ok: false, brokenAt: 7 });
    expect(await checkLog(log.slice(0, -1))).toMatchObject({ ok: false, brokenAt: 15 });
  });

  it("cannot be edited in the database, and a forced edit is caught", async () => {
    const db = getDb();
    const refused = (query: ReturnType<typeof sql>) =>
      db.execute(query).then(() => "allowed", (e: { cause?: Error } & Error) => String(e.cause?.message ?? e.message));
    for (const query of [
      sql`update signal_log set hash = 'x' where sequence = 1`,
      sql`delete from signal_log`,
      sql`truncate signal_log`,
      sql`update audit_log set actor = 'x'`,
      sql`delete from audit_log`,
      sql`truncate audit_log`,
    ])
      expect(await refused(query)).toContain("append-only");

    await db.execute(sql`alter table signal_log disable trigger user`);
    await db.execute(sql`update signal_log set payload = jsonb_set(payload, '{stop}', '"1"') where sequence = 2`);
    expect(await checkLog()).toMatchObject({ ok: false, brokenAt: 2, reason: expect.stringContaining("changed") });
    await db.execute(sql`update signal_log set payload = jsonb_set(payload, '{stop}', '"3100"') where sequence = 2`);
    await db.execute(sql`alter table signal_log enable trigger user`);
    expect(await checkLog()).toMatchObject({ ok: true });
  });
});

describe("GET /api/signals", () => {
  it("is 404 until the flag is on, then shows every call including open ones", async () => {
    expect((await publicSignals(get("/api/signals", admin))).status).toBe(404);
    const flag = (enabled: string, confirm = "") => flagRoute(postForm("/", { key: "public_signals", enabled, confirm }, admin));
    expect((await flag("true")).status).toBe(400);
    expect((await publicSignals(get("/api/signals"))).status).toBe(404);

    expect((await flag("true", "public_signals")).status).toBe(303);
    const { signals } = (await (await publicSignals(get("/api/signals"))).json()) as SignalsResponse;
    expect(signals).toHaveLength(14);
    expect(signals.filter((s) => s.status === "open")).toHaveLength(13);
    const closed = signals[0] as ClosedSignal;
    expect(closed.resultAfterFees).toBeCloseTo((58000 - 60000.5) / 60000.5 - 0.0015, 6);
    expect(closed.closeEntry.sequence).toBe(3);

    expect((await flag("false")).status).toBe(303);
    expect((await publicSignals(get("/api/signals"))).status).toBe(404);
    expect(await getDb().$count(signalLog)).toBe(15);
  });

  it("fails closed when the database is unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const flags = await import("@/server/flags");
    vi.spyOn(flags, "isEnabled").mockRejectedValue(new Error("down"));
    expect((await publicSignals(get("/api/signals"))).status).toBe(500);
  });
});
