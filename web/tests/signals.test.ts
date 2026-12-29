import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as flagRoute } from "@/app/api/admin/flags/route";
import { GET as priceRoute } from "@/app/api/admin/market/price/route";
import { POST as endProRoute } from "@/app/api/admin/pro/end/route";
import { POST as grantProRoute } from "@/app/api/admin/pro/grant/route";
import { POST as settingsRoute } from "@/app/api/admin/settings/route";
import { POST as cancelRoute } from "@/app/api/admin/signals/cancel/route";
import { POST as closeRoute } from "@/app/api/admin/signals/close/route";
import { POST as createRoute } from "@/app/api/admin/signals/create/route";
import { POST as noteRoute } from "@/app/api/admin/signals/note/route";
import { POST as exportRoute } from "@/app/api/admin/waitlist/export/route";
import { GET as sessionRoute } from "@/app/api/auth/session/route";
import { GET as cronTrack } from "@/app/api/cron/track/route";
import { GET as resultsRoute } from "@/app/api/results/route";
import { GET as signalRoute } from "@/app/api/signals/[id]/route";
import { GET as signalsRoute } from "@/app/api/signals/route";
import { getDb } from "@/db/client";
import { auditLog, entitlements, featureFlags, jobClaims, rateLimits, signalLog, signals, users } from "@/db/schema";
import type { FullSignal, ResultsResponse, SessionResponse, Signal, SignalResponse, SignalsResponse } from "@/lib/contracts";
import { verifyChain } from "@/server/signals/hash";
import { addNote, checkLog, createSignal, readLog, saveProgress } from "@/server/signals/log";
import { totalsOf } from "@/server/signals/results";
import { trackAll } from "@/server/signals/tracker";
import { FakeMarket, LONG } from "./market";
import { captureEmails, createTestDatabase, get, postForm, signIn, signInAdmin, SITE } from "./setup";

createTestDatabase();
const MINUTE = 60_000;
const NOW = Date.now();
/** A whole minute, two hours ago. */
const T0 = Math.floor(NOW / MINUTE) * MINUTE - 120 * MINUTE;
const market = new FakeMarket();

let admin: string;
let member: string;
beforeAll(async () => {
  const emails = captureEmails();
  admin = (await signInAdmin(emails)).cookie;
  member = await signIn(emails, "member@example.com");
});
beforeEach(async () => {
  vi.restoreAllMocks();
  market.down = false;
  market.outages = [];
  market.prices = { BTCUSDT: [[0, 105]], ETHUSDT: [[0, 105]] };
  market.install();
  const db = getDb();
  await db.execute(sql`alter table signal_log disable trigger user`);
  await db.execute(sql`alter table audit_log disable trigger user`);
  for (const table of [signalLog, auditLog, signals, featureFlags, jobClaims, entitlements, rateLimits]) await db.delete(table);
  await db.execute(sql`alter table signal_log enable trigger user`);
  await db.execute(sql`alter table audit_log enable trigger user`);
  await db.execute(sql`update settings set value = 2`);
});

const post = async (change: Partial<Parameters<typeof createSignal>[2]> = {}, at = T0) => {
  const id = randomUUID();
  await createSignal("test", id, { ...LONG, expiresAt: new Date(at + 7 * 24 * 60 * MINUTE).toISOString(), ...change }, new Date(at));
  return id;
};
/** The price path of BTC, in minutes after T0. */
const path = (...moves: [number, number][]) =>
  (market.prices.BTCUSDT = [[0, 105], ...moves.map(([m, p]): [number, number] => [T0 + m * MINUTE, p])]);
const kinds = async () => (await readLog()).map((e) => e.kind);
const statusOf = async (id: string) => (await getDb().select().from(signals).where(eq(signals.id, id)))[0].status;
const list = async (query = "", cookie = "") => (await (await signalsRoute(get(`/api/signals${query}`, cookie))).json()) as SignalsResponse;
const one = async (id: string) =>
  ((await (await signalRoute(get("/"), { params: Promise.resolve({ id }) })).json()) as SignalResponse).signal;

const form = {
  id: "",
  symbol: "BTCUSDT",
  direction: "long",
  timeframe: "4h",
  pattern: "bull-flag",
  entry: "100.50",
  stop: "90",
  tp1: "110",
  tp2: "120",
  tp3: "130",
  reason: "Test reason",
  waitHours: "24",
  confirm: "yes",
};

describe("tracking", () => {
  it("records every event once, however often and in parallel it runs", async () => {
    const id = await post();
    path([5, 99], [20, 111], [40, 121], [60, 109]);
    await trackAll(T0 + 10 * MINUTE);
    expect(await kinds()).toEqual(["created", "entry"]);
    await Promise.all(Array.from({ length: 8 }, () => trackAll()));
    await trackAll();
    await trackAll(T0 + 30 * MINUTE);
    expect(await kinds()).toEqual(["created", "entry", "tp1", "tp2", "trailing_stop"]);
    expect(await statusOf(id)).toBe("closed");
    expect(await checkLog()).toMatchObject({ ok: true, entries: 5 });
  });

  it("drops the work of a run that was overtaken by another run or by the owner", async () => {
    const id = await post();
    const [before] = await getDb().select().from(signals);
    const nothing = { events: [], referencePrice: "105" };
    expect(await saveProgress(before, { ...nothing, checkedUntil: new Date(T0 + 20 * MINUTE) })).toBe(true);
    // Another run moved on: going back in time is refused.
    expect(await saveProgress(before, { ...nothing, checkedUntil: new Date(T0 + 10 * MINUTE) })).toBe(false);
    // The owner cancelled, which leaves the checked time as it was.
    const [current] = await getDb().select().from(signals);
    const cancel = { kind: "cancelled", at: "", price: null, closedPercent: 0, resultAfterFees: null, text: "x", seenOn: "live", unclear: false } as const;
    expect(await saveProgress(current, { events: [cancel], checkedUntil: current.checkedUntil, referencePrice: "105" })).toBe(true);
    expect(await saveProgress(current, { ...nothing, checkedUntil: new Date(T0 + 30 * MINUTE) })).toBe(false);
    expect(await statusOf(id)).toBe("cancelled");
  });

  it("finds the same events after sleeping as when running every minute", async () => {
    path([5, 99], [20, 111], [50, 100]);
    await post();
    for (let m = 1; m <= 100; m += 3) await trackAll(T0 + m * MINUTE);
    const often = (await readLog()).map((e) => [e.kind, "at" in e.payload && e.payload.at]);
    await post();
    await trackAll();
    const once = (await readLog()).slice(often.length).map((e) => [e.kind, "at" in e.payload && e.payload.at]);
    expect(once).toEqual(often);
    expect(once.map(([k]) => k)).toEqual(["created", "entry", "tp1", "breakeven"]);
  });

  it("loses nothing when the exchange is down, and one failing coin does not stop the others", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const btc = await post();
    const eth = await post({ symbol: "ETHUSDT" });
    path([5, 99], [20, 111]);
    market.prices.ETHUSDT = market.prices.BTCUSDT;
    market.down = ["BTCUSDT"];
    expect(await trackAll()).toEqual({ checked: 1, failed: 1 });
    expect([await statusOf(btc), await statusOf(eth)]).toEqual(["waiting", "tp1"]);
    market.down = false;
    expect(await trackAll()).toEqual({ checked: 2, failed: 0 });
    expect(await statusOf(btc)).toBe("tp1");
  });

  it("uses the first price after an exchange outage", async () => {
    const id = await post();
    path([5, 99], [40, 85]);
    market.outages = [[T0 + 30 * MINUTE, T0 + 60 * MINUTE]];
    await trackAll();
    expect(await one(id)).toMatchObject({ status: "stopped", closedAt: new Date(T0 + 60 * MINUTE).toISOString(), resultAfterFees: -0.152 });
  });

  it("ends a signal that was never entered", async () => {
    const id = await post({ expiresAt: new Date(T0 + 30 * MINUTE).toISOString() });
    path([40, 99]);
    await trackAll();
    expect(await kinds()).toEqual(["created", "expired"]);
    expect(await one(id)).toMatchObject({ status: "cancelled", resultAfterFees: null, closedAt: new Date(T0 + 30 * MINUTE).toISOString() });
  });

  it("runs from the scheduled address, only with the secret", async () => {
    await post();
    path([5, 99]);
    const call = (secret: string) => cronTrack(new Request(SITE, { headers: { authorization: `Bearer ${secret}` } }));
    expect((await call("wrong")).status).toBe(404);
    expect(await kinds()).toEqual(["created"]);
    expect(await (await call("test-cron-secret-test-cron-secret")).json()).toEqual({ checked: 1, failed: 0, emails: { sent: 0, failed: 0 } });
    expect(await kinds()).toEqual(["created", "entry"]);
  });

  it("starts by itself when someone opens the site, at most once a minute", async () => {
    await post();
    path([5, 99]);
    const first = await list();
    expect(first.signals[0].status).toBe("active");
    expect(Date.now() - Date.parse(first.checkedAt!)).toBeLessThan(10_000);
    market.calls = 0;
    await Promise.all(Array.from({ length: 10 }, () => list()));
    expect(market.calls).toBe(0);
  });
});

describe("the log", () => {
  it("stays one chain when many things happen at once, and a double tap saves one signal", async () => {
    const id = randomUUID();
    const plan = { ...LONG, expiresAt: new Date(NOW + MINUTE).toISOString() };
    const saved = await Promise.all(Array.from({ length: 6 }, () => createSignal("test", id, plan)));
    expect(saved.filter(Boolean)).toHaveLength(1);
    await Promise.all([...Array.from({ length: 8 }, () => post()), ...Array.from({ length: 5 }, () => addNote("test", id, "note"))]);
    expect(await checkLog()).toMatchObject({ ok: true, entries: 14 });
    expect((await getDb().select().from(auditLog)).filter((a) => a.action.startsWith("signal."))).toHaveLength(14);
  });

  it("detects every kind of change", async () => {
    const id = await post();
    path([5, 99], [20, 111]);
    await trackAll();
    const log = await readLog();
    const change = (i: number, edit: object) => verifyChain(log.map((e, n) => (n === i ? { ...e, ...edit } : e)));
    expect(change(0, { payload: { ...log[0].payload, stop: "50" } })).toMatchObject({ ok: false, brokenAt: 1 });
    expect(change(1, { payload: { ...log[1].payload, price: "99" } })).toMatchObject({ ok: false, brokenAt: 2 });
    expect(change(2, { createdAt: new Date(0) })).toMatchObject({ ok: false, brokenAt: 3 });
    expect(change(2, { hash: "0".repeat(64) })).toMatchObject({ ok: false, brokenAt: 3 });
    expect(verifyChain(log.filter((_, n) => n !== 1))).toMatchObject({ ok: false, brokenAt: 2 });
    expect(await checkLog(log.slice(0, -1))).toMatchObject({ ok: false, brokenAt: 3 });

    await getDb().update(signals).set({ status: "tp2" }).where(eq(signals.id, id));
    expect(await checkLog()).toMatchObject({ ok: false, reason: expect.stringContaining("signals list") });
    await getDb().delete(signals);
    expect(await checkLog()).toMatchObject({ ok: false, reason: expect.stringContaining("signals list") });
  });

  it("cannot be edited, and the database itself refuses a repeated or second final event", async () => {
    const id = await post();
    path([5, 99], [20, 89]);
    await trackAll();
    const db = getDb();
    const outcome = (query: ReturnType<typeof sql>) =>
      db.execute(query).then(() => "allowed", (e: { cause?: Error } & Error) => String(e.cause?.message ?? e.message));
    for (const query of [
      sql`update signal_log set hash = 'x' where sequence = 1`,
      sql`delete from signal_log`,
      sql`truncate signal_log`,
      sql`update audit_log set actor = 'x'`,
      sql`delete from audit_log`,
      sql`truncate audit_log`,
    ])
      expect(await outcome(query)).toContain("append-only");
    const add = (kind: string) =>
      outcome(sql`insert into signal_log (sequence, kind, signal_id, payload, created_at, previous_hash, hash) values (4, ${kind}, ${id}, '{}', now(), 'p', 'h')`);
    expect(await add("entry")).toContain("signal_log_signal_kind_idx");
    expect(await add("tp3")).toContain("signal_log_one_end_idx");
  });
});

describe("the owner's actions", () => {
  const act = (route: typeof cancelRoute, signalId: string, extra = {}) =>
    route(postForm("/", { signalId, text: "My reason", confirm: "yes", ...extra }, admin));

  it("saves a new signal with the live price, once per form", async () => {
    const id = randomUUID();
    for (let i = 0; i < 2; i++) {
      const response = await createRoute(postForm("/", { ...form, id }, admin));
      expect([response.status, response.headers.get("location")]).toEqual([303, `/admin/signals/${id}`]);
    }
    const log = await readLog();
    expect(log).toHaveLength(1);
    expect(log[0].payload).toMatchObject({ entry: "100.5", targets: ["110", "120", "130"], marketPrice: "105", pattern: "bull-flag", example: false });
  });

  it("still saves when there is no live price, and takes the first market price later", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await post({ marketPrice: null });
    path([5, 99]);
    await trackAll();
    expect(await statusOf(id)).toBe("active");
    expect((await getDb().select().from(signals))[0].referencePrice).toBe("105");
    market.down = true;
    const other = randomUUID();
    expect((await createRoute(postForm("/", { ...form, id: other }, admin))).status).toBe(303);
    expect((await readLog()).at(-1)!.payload).toMatchObject({ marketPrice: null });
  });

  it.each([
    [{ stop: "101" }, "stop"],
    [{ direction: "short" }, "stop"],
    [{ tp1: "100" }, "tp1"],
    [{ tp2: "110" }, "tp2"],
    [{ tp3: "119" }, "tp3"],
    [{ tp3: "" }, "tp3"],
    [{ entry: "1e5" }, "entry"],
    [{ entry: "0" }, "entry"],
    [{ reason: "" }, "reason"],
    [{ confirm: "" }, "confirm"],
    [{ symbol: "RELIANCE" }, "symbol"],
    [{ timeframe: "3h" }, "timeframe"],
    [{ pattern: "../x" }, "pattern"],
    [{ id: "1" }, "id"],
  ])("refuses %j", async (change, field) => {
    const response = await createRoute(postForm("/", { ...form, id: randomUUID(), ...change }, admin));
    expect(response.status).toBe(400);
    expect(await response.text()).toContain(field);
    expect(await readLog()).toEqual([]);
  });

  it("cancels a waiting signal, but not one the market has just entered", async () => {
    const quiet = await post();
    expect((await act(cancelRoute, quiet)).status).toBe(303);
    expect(await one(quiet)).toMatchObject({ status: "cancelled", resultAfterFees: null, events: [{}, { kind: "cancelled", text: "My reason" }] });
    expect((await act(cancelRoute, quiet)).status).toBe(409);

    const entered = await post();
    market.prices.BTCUSDT = [[0, 105], [Date.now() - 5_000, 99]];
    expect((await act(cancelRoute, entered)).status).toBe(409);
    expect(await statusOf(entered)).toBe("active");
  });

  it("closes the rest at the live price, unless the stop was hit just before", async () => {
    const id = await post();
    path([5, 99], [20, 111], [40, 107]);
    expect((await act(closeRoute, id)).status).toBe(303);
    // Half at 110 and half at 107, minus fees.
    expect(await one(id)).toMatchObject({ status: "closed", resultAfterFees: 0.083 });
    expect((await readLog()).at(-1)!.payload).toMatchObject({ price: "107", closedPercent: 50, text: "My reason", seenOn: "live" });
    expect((await act(closeRoute, id)).status).toBe(409);

    const late = await post();
    market.prices.BTCUSDT = [[0, 105], [T0 + 5 * MINUTE, 99], [Date.now() - 5_000, 80], [Date.now() - 4_000, 105]];
    expect((await act(closeRoute, late)).status).toBe(409);
    expect(await statusOf(late)).toBe("stopped");
  });

  it("changes nothing when the exchange is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await post();
    path([5, 99]);
    await trackAll();
    market.down = true;
    expect((await act(closeRoute, id)).status).toBe(502);
    expect(await statusOf(id)).toBe("active");
  });

  it("adds notes, even after the end", async () => {
    const id = await post();
    await act(cancelRoute, id);
    expect((await act(noteRoute, id, { text: "Lesson learned" })).status).toBe(303);
    expect(((await one(id)) as FullSignal).events.at(-1)).toMatchObject({ kind: "note", text: "Lesson learned", closedShare: 0 });
    expect((await act(noteRoute, randomUUID())).status).toBe(404);
  });

  it("is only for an admin with the second step, from our own site", async () => {
    const id = await post();
    const all = async (cookie: string, origin?: string) => {
      const send = (route: typeof cancelRoute, body: Record<string, string>) => route(postForm("/", body, cookie, origin));
      const action = { signalId: id, text: "abc", confirm: "yes" };
      return Promise.all([
        send(createRoute, { ...form, id: randomUUID() }),
        send(cancelRoute, action),
        send(closeRoute, action),
        send(noteRoute, action),
        send(settingsRoute, { free_active_signals: "9" }),
        send(grantProRoute, { email: "member@example.com", days: "30" }),
        send(endProRoute, { userId: "x" }),
        send(exportRoute, {}),
        send(flagRoute, { key: "public_signals", enabled: "false" }),
      ]).then((rs) => [...new Set(rs.map((r) => r.status))]);
    };
    expect(await all("")).toEqual([401]);
    expect(await all(member)).toEqual([403]);
    expect(await all(admin, "https://evil.test")).toEqual([403]);
    expect(await kinds()).toEqual(["created"]);
    const price = (cookie: string) => priceRoute(get("/?symbol=BTCUSDT", cookie)).then((r) => r.status);
    expect([await price(""), await price(member), await price(admin)]).toEqual([401, 403, 200]);
  });
});

describe("who sees what", () => {
  const SECRETS = ["100", "90", "110", "120", "130", "Secret reason", "entry", "stop", "targets", "reason", "events", "expiresAt", "hash", "fill"];
  const setPro = (route: typeof grantProRoute, body: Record<string, string>) => route(postForm("/", body, admin));

  it("shows closed signals and the oldest open ones in full, and hides everything else completely", async () => {
    path([5, 99], [20, 111]);
    const ids = [];
    for (let i = 0; i < 5; i++) ids.push(await post({}, T0 + i * 1000));
    const closed = await post({ expiresAt: new Date(T0 + 2 * MINUTE).toISOString() });
    await trackAll();
    const { signals: seen, counts } = await list();
    const locked = Object.fromEntries(seen.map((s) => [s.id, s.locked]));
    expect(ids.map((id) => locked[id])).toEqual([false, false, true, true, true]);
    expect(locked[closed]).toBe(false);
    expect(counts).toEqual({ waiting: 0, active: 5, closed: 1 });

    for (const s of [...seen.filter((x) => x.locked), await one(ids[4])]) {
      expect(Object.keys(s).sort()).toEqual(["coin", "createdAt", "direction", "example", "id", "locked", "pattern", "status", "symbol", "timeframe"]);
      const text = JSON.stringify({ ...s, id: "", createdAt: "" });
      for (const secret of SECRETS) expect(text).not.toContain(secret);
    }
    expect(await one(ids[0])).toMatchObject({ entry: "100", reason: "Secret reason", currentStop: "100" });
  });

  it("follows the number of free signals set by the owner", async () => {
    for (let i = 0; i < 4; i++) await post();
    const free = async (n: string) => {
      expect((await settingsRoute(postForm("/", { free_active_signals: n }, admin))).status).toBe(303);
      return (await list()).signals.filter((s) => !s.locked).length;
    };
    expect([await free("0"), await free("3"), await free("99")]).toEqual([0, 3, 4]);
    expect((await settingsRoute(postForm("/", { free_active_signals: "-1" }, admin))).status).toBe(400);
  });

  it("opens everything for PRO, until it ends or is ended, with a record of each change", async () => {
    await getDb().execute(sql`update settings set value = 0`);
    await post();
    const sees = async (cookie: string) => !(await list("", cookie)).signals[0].locked;
    const pro = async () => ((await (await sessionRoute(get("/", member))).json()) as { pro: boolean } & SessionResponse).pro;
    expect([await sees(""), await sees(member), await pro(), await sees(admin)]).toEqual([false, false, false, true]);

    expect((await setPro(grantProRoute, { email: "nobody@example.com", days: "30" })).status).toBe(404);
    expect((await setPro(grantProRoute, { email: "Member@example.com", days: "30" })).status).toBe(303);
    expect([await sees(member), await pro(), await sees("")]).toEqual([true, true, false]);

    await getDb().update(entitlements).set({ endsAt: new Date(Date.now() - 1000) });
    expect([await sees(member), await pro()]).toEqual([false, false]);

    const [{ id: userId }] = await getDb().select().from(users).where(eq(users.email, "member@example.com"));
    await setPro(grantProRoute, { email: "member@example.com", days: "30" });
    await setPro(grantProRoute, { email: "member@example.com", days: "forever" });
    expect(await sees(member)).toBe(true);
    expect((await setPro(endProRoute, { userId })).status).toBe(303);
    expect([await sees(member), await pro()]).toEqual([false, false]);
    expect((await setPro(endProRoute, { userId })).status).toBe(409);
    const log = (await getDb().select().from(auditLog).orderBy(auditLog.id)).filter((a) => a.action.startsWith("pro."));
    expect(log.map((a) => [a.action, a.detail.userId])).toEqual([["pro.grant", userId], ["pro.grant", userId], ["pro.grant", userId], ["pro.end", userId]]);
    expect(JSON.stringify(log)).not.toContain("@");
  });

  it("filters and pages without repeats or gaps", async () => {
    for (let i = 0; i < 23; i++) await post({ symbol: i % 2 ? "BTCUSDT" : "ETHUSDT" });
    const first = await list();
    const second = await list(`?cursor=${first.nextCursor}`);
    expect([first.signals.length, second.signals.length, second.nextCursor]).toEqual([20, 3, null]);
    const sequence = new Map((await getDb().select().from(signals)).map((s) => [s.id, s.sequence]));
    expect([...first.signals, ...second.signals].map((s) => sequence.get(s.id))).toEqual(Array.from({ length: 23 }, (_, i) => 23 - i));
    const eth = await list("?symbol=ETHUSDT&status=waiting&direction=long");
    expect([eth.signals.length, eth.counts.waiting, (await list("?direction=short")).signals.length]).toEqual([12, 12, 0]);
    for (const bad of ["?status=open", "?symbol=X", "?cursor=-1", "?cursor=abc"]) expect((await signalsRoute(get(`/api/signals${bad}`))).status).toBe(400);
  });
});

describe("the switch", () => {
  const all = () =>
    Promise.all([
      signalsRoute(get("/api/signals")),
      signalRoute(get("/"), { params: Promise.resolve({ id: randomUUID() }) }),
      resultsRoute(get("/api/results")),
    ]).then((rs) => rs.map((r) => r.status));
  const flag = (enabled: string, confirm = "") => flagRoute(postForm("/", { key: "public_signals", enabled, confirm }, admin));

  it("is on for local work, and one switch turns everything off and on", async () => {
    expect(await all()).toEqual([200, 404, 200]);
    expect((await flag("false")).status).toBe(303);
    expect(await all()).toEqual([404, 404, 404]);
    expect((await flag("true")).status).toBe(400);
    expect((await flag("true", "public_signals")).status).toBe(303);
    expect(await all()).toEqual([200, 404, 200]);
  });

  it("is off on the live site until the owner turns it on", async () => {
    vi.stubEnv("VERCEL", "1");
    try {
      const { isEnabled } = await import("@/server/flags");
      expect(await isEnabled("public_signals")).toBe(false);
      await flag("true", "public_signals");
      expect(await isEnabled("public_signals")).toBe(true);
    } finally {
      vi.stubEnv("VERCEL", undefined);
    }
  });

  it("shows nothing when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const flags = await import("@/server/flags");
    vi.spyOn(flags, "isEnabled").mockRejectedValue(new Error("down"));
    expect(await all()).toEqual([500, 500, 500]);
  });
});

describe("results", () => {
  const read = async (range: string) => (await (await resultsRoute(get(`/api/results?range=${range}`))).json()) as ResultsResponse;

  it("lists every finished signal, including losses and cancelled ones, and adds them up", async () => {
    path([5, 99], [20, 111], [21, 121], [22, 131], [30, 105], [35, 99], [40, 89], [50, 105]);
    const win = await post();
    const loss = await post({}, T0 + 32 * MINUTE);
    const expired = await post({ entry: "50", stop: "40", targets: ["60", "70", "80"], expiresAt: new Date(T0 + 60 * MINUTE).toISOString() });
    await post({}, T0 + 55 * MINUTE);
    const { totals, trades, method, containsExamples } = await read("all");
    expect(trades.map((t) => t.id)).toEqual([expired, loss, win]);
    expect(trades.map((t) => t.resultAfterFees)).toEqual([null, -0.112, 0.173]);
    expect(totals).toEqual({
      count: 2, wins: 1, losses: 1, breakeven: 0, cancelled: 1, stillOpen: 1,
      winRate: 0.5, averageWin: 0.173, averageLoss: -0.112, averageResult: 0.0305, totalResult: 0.061,
    });
    expect(method).toMatchObject({ split: [0.5, 0.25, 0.25], feesRate: 0.002, leverage: 1 });
    expect(method.rules.length).toBeGreaterThan(3);
    expect(containsExamples).toBe(false);
  });

  it("chooses the period by when a signal finished", async () => {
    const day = 24 * 60 * MINUTE;
    for (const age of [10, 40, 100]) await post({ expiresAt: new Date(T0 - age * day + MINUTE).toISOString(), example: age === 100 }, T0 - age * day);
    const [short, middle, all] = [await read("30"), await read("90"), await read("all")];
    expect([short, middle, all].map((r) => r.trades.length)).toEqual([1, 2, 3]);
    expect([short, middle, all].map((r) => r.containsExamples)).toEqual([false, false, true]);
    expect((await resultsRoute(get("/api/results?range=7"))).status).toBe(400);
  });

  it("counts wins and losses by money after fees, not by targets hit", () => {
    const trade = (resultAfterFees: number | null) => ({ status: resultAfterFees === null ? "cancelled" : "closed", resultAfterFees }) as Signal as FullSignal;
    expect(totalsOf([0.1, -0.05, 0.0004, -0.0005, 0.0006, null].map(trade), 0)).toMatchObject({
      count: 5, wins: 2, losses: 1, breakeven: 2, cancelled: 1, winRate: 0.4, averageWin: 0.0503, averageLoss: -0.05,
    });
    expect(totalsOf([], 3)).toEqual({
      count: 0, wins: 0, losses: 0, breakeven: 0, cancelled: 0, stillOpen: 3,
      winRate: null, averageWin: null, averageLoss: null, averageResult: null, totalResult: 0,
    });
  });
});
