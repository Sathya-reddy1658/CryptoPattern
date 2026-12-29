import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as offPage, POST as offRoute } from "@/app/api/alerts/off/route";
import { GET as readAlerts, POST as writeAlerts } from "@/app/api/alerts/route";
import { POST as removeRoute } from "@/app/api/admin/breakdowns/remove/route";
import { POST as saveRoute } from "@/app/api/admin/breakdowns/save/route";
import { POST as createRoute } from "@/app/api/admin/signals/create/route";
import { GET as oneBreakdown } from "@/app/api/breakdowns/[signalId]/route";
import { GET as breakdownsRoute } from "@/app/api/breakdowns/route";
import { getDb } from "@/db/client";
import { alertSettings, auditLog, featureFlags, jobClaims, rateLimits, signalEmails, signalLog, signals, tradeBreakdowns, users } from "@/db/schema";
import type { BreakdownsResponse, FullBreakdown } from "@/lib/contracts";
import { sendSignalEmails } from "@/server/alerts/send";
import { endPro, grantPro } from "@/server/billing/entitlements";
import * as mail from "@/server/email";
import { setFlag } from "@/server/flags";
import { addNote, createSignal } from "@/server/signals/log";
import { trackAll } from "@/server/signals/tracker";
import { FakeMarket, LONG } from "./market";
import { captureEmails, createTestDatabase, get, post, postForm, signIn, signInAdmin, SITE } from "./setup";

createTestDatabase();
const MINUTE = 60_000;
const market = new FakeMarket();
let admin: string;
let fan: string;
let free: string;
type Mail = Parameters<typeof mail.sendEmail>[0];
let sent: Mail[];
let sender: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  const emails = captureEmails();
  admin = (await signInAdmin(emails)).cookie;
  fan = await signIn(emails, "fan@example.com");
  free = await signIn(emails, "free@example.com");
});
beforeEach(async () => {
  vi.restoreAllMocks();
  market.prices = { BTCUSDT: [[0, 105]] };
  market.install();
  const db = getDb();
  await db.execute(sql`alter table signal_log disable trigger user`);
  await db.execute(sql`alter table audit_log disable trigger user`);
  for (const table of [signalEmails, tradeBreakdowns, signalLog, auditLog, signals, featureFlags, jobClaims, alertSettings, rateLimits]) await db.delete(table);
  await db.execute(sql`alter table signal_log enable trigger user`);
  await db.execute(sql`alter table audit_log enable trigger user`);
  await grantPro("test", "fan@example.com", null);
  sent = [];
  sender = vi.spyOn(mail, "sendEmail").mockImplementation(async (message: Mail) => void sent.push(message));
});

const idOf = async (email: string) => (await getDb().select().from(users).where(eq(users.email, email)))[0].id;
const setAlerts = (cookie: string, signalEmails: boolean, locale = "en") => writeAlerts(post("/", { signalEmails, locale }, cookie));
/** Emails turned on an hour ago, so signals posted since then count. */
const turnOn = async (cookie = fan, locale = "en") => {
  expect((await setAlerts(cookie, true, locale)).status).toBe(200);
  await getDb().update(alertSettings).set({ enabledAt: new Date(Date.now() - 3 * 60 * MINUTE) }).where(eq(alertSettings.signalEmails, true));
};
const postSignal = async (minutesAgo = 120, example = false) => {
  const id = randomUUID();
  const at = Math.floor(Date.now() / MINUTE) * MINUTE - minutesAgo * MINUTE;
  await createSignal("test", id, { ...LONG, example, expiresAt: new Date(at + 7 * 24 * 60 * MINUTE).toISOString() }, new Date(at));
  return { id, at };
};
/** Entry, TP1, TP2 and TP3, ten minutes apart. */
const runToTp3 = async (at: number) => {
  market.prices.BTCUSDT = [[0, 105], [at + 10 * MINUTE, 100], [at + 20 * MINUTE, 110], [at + 30 * MINUTE, 120], [at + 40 * MINUTE, 130]];
  await trackAll();
};
const subjects = () => sent.map((m) => m.subject);

describe("alert settings", () => {
  it("can be turned on with PRO only, and off by anyone", async () => {
    expect((await readAlerts(get("/"))).status).toBe(401);
    expect(await (await readAlerts(get("/", free))).json()).toEqual({ signalEmails: false, locale: "en", available: false });
    const refused = await setAlerts(free, true);
    expect([refused.status, (await refused.json()).error.code]).toEqual([403, "PRO_REQUIRED"]);
    expect((await setAlerts(free, false)).status).toBe(200);
    expect(await (await setAlerts(fan, true, "hinglish")).json()).toEqual({ signalEmails: true, locale: "hinglish", available: true });
    expect((await setAlerts(fan, true, "fr")).status).toBe(400);
  });

  it("keeps the first moment when saved again while on", async () => {
    await turnOn();
    const at = async () => (await getDb().select().from(alertSettings).where(eq(alertSettings.signalEmails, true)))[0].enabledAt!.getTime();
    const before = await at();
    await setAlerts(fan, true, "hinglish");
    expect(await at()).toBe(before);
    await setAlerts(fan, false);
    await setAlerts(fan, true);
    expect(await at()).toBeGreaterThan(before);
  });
});

describe("signal emails", () => {
  it("sends each event once, however many runs overlap", async () => {
    await turnOn();
    const { id, at } = await postSignal();
    await Promise.all(Array.from({ length: 6 }, () => sendSignalEmails()));
    expect(subjects()).toEqual(["BTC long: New signal"]);
    await runToTp3(at);
    await addNote("test", id, "Only a note");
    await Promise.all(Array.from({ length: 6 }, () => sendSignalEmails()));
    await sendSignalEmails();
    expect(subjects().sort()).toEqual([
      "BTC long: Entry reached",
      "BTC long: New signal",
      "BTC long: TP1 hit, half closed",
      "BTC long: TP2 hit, another quarter closed",
      "BTC long: TP3 hit, trade finished",
    ]);
    expect(new Set(sent.map((m) => m.idempotencyKey)).size).toBe(5);
    expect(sent.every((m) => m.to === "fan@example.com")).toBe(true);
  });

  it("says what a follower needs, as it was at that event", async () => {
    await turnOn(fan, "hinglish");
    const { id, at } = await postSignal();
    await runToTp3(at);
    await sendSignalEmails();
    const [created, , tp1, , tp3] = sent;
    expect(created.text).toContain("Entry: 100\nStop: 90\nTargets: 110 / 120 / 130");
    expect(created.text).toContain("Secret reason");
    expect(created.text).toContain(`${SITE}/hinglish/signals/${id}`);
    // The trade is already over, but the TP1 email must not give that away or change on a retry.
    expect(tp1.subject).toBe("BTC long: TP1 hit, aadha close");
    expect(tp1.text).toContain("Abhi stop: 100");
    expect(tp1.text).not.toContain("result");
    expect(tp3.text).toMatch(/result, bina leverage: \+\d+\.\d\d%/);
  });

  it("goes to nobody without PRO, with emails off, or for events before they were turned on", async () => {
    await turnOn();
    await endPro("test", await idOf("fan@example.com"));
    await postSignal();
    await sendSignalEmails();
    expect(sent).toEqual([]);
    await grantPro("test", "fan@example.com", null);
    await setAlerts(fan, false);
    await sendSignalEmails();
    await setAlerts(fan, true);
    await sendSignalEmails();
    expect(sent).toEqual([]);
  });

  it("skips examples, old news, and everything while signals are switched off", async () => {
    await turnOn();
    await getDb().update(alertSettings).set({ enabledAt: new Date(0) });
    await postSignal(120, true);
    await postSignal(24 * 60);
    await sendSignalEmails();
    expect(sent).toEqual([]);
    await postSignal();
    await setFlag("test", "public_signals", false);
    await sendSignalEmails();
    expect(sent).toEqual([]);
    await setFlag("test", "public_signals", true);
    await sendSignalEmails();
    expect(sent).toHaveLength(1);
  });

  it("tries again after a failure, with the same email, and gives up in the end", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await turnOn();
    await postSignal();
    const tried: Mail[] = [];
    sender.mockImplementation(async (message: Mail) => {
      tried.push(message);
      throw new Error("email company is down");
    });
    expect(await sendSignalEmails()).toEqual({ sent: 0, failed: 1 });
    await sendSignalEmails();
    expect(tried).toHaveLength(1);
    const later = () => getDb().update(signalEmails).set({ claimedAt: new Date(Date.now() - 11 * MINUTE) });
    for (let i = 0; i < 8; i++) {
      await later();
      await sendSignalEmails();
    }
    expect(tried).toHaveLength(5);
    expect(new Set(tried.map((m) => JSON.stringify(m))).size).toBe(1);

    await getDb().update(signalEmails).set({ attempts: 1 });
    sender.mockImplementation(async (message: Mail) => void sent.push(message));
    await later();
    expect(await sendSignalEmails()).toEqual({ sent: 1, failed: 0 });
    await later();
    await sendSignalEmails();
    expect(sent).toHaveLength(1);
  });

  it("sends more than one batch", async () => {
    await turnOn();
    for (let i = 0; i < 23; i++) await postSignal(100 - i);
    expect(await sendSignalEmails()).toEqual({ sent: 23, failed: 0 });
    // A full batch of finished work must not stand in the way of something new.
    await getDb().update(signalEmails).set({ claimedAt: new Date(Date.now() - 11 * MINUTE) });
    await postSignal(1);
    expect(await sendSignalEmails()).toEqual({ sent: 1, failed: 0 });
  });

  it("starts by itself when the owner posts", async () => {
    await turnOn();
    const form = {
      id: randomUUID(), symbol: "BTCUSDT", direction: "long", timeframe: "4h", pattern: "", entry: "100", stop: "90",
      tp1: "110", tp2: "120", tp3: "130", reason: "A reason", waitHours: "24", confirm: "yes",
    };
    expect((await createRoute(postForm("/", form, admin))).status).toBe(303);
    await vi.waitFor(() => expect(subjects()).toEqual(["BTC long: New signal"]));
  });

  it("turns off with one click, but not when a scanner only opens the link", async () => {
    await turnOn();
    await postSignal();
    await sendSignalEmails();
    const link = /<(.+)>/.exec(sent[0].headers!["List-Unsubscribe"])![1];
    expect(sent[0].text).toContain(link);
    const state = async () => (await (await readAlerts(get("/", fan))).json()).signalEmails;
    expect((await offPage(new Request(link))).status).toBe(200);
    expect((await offRoute(new Request(link.slice(0, -3) + "abc", { method: "POST" }))).status).toBe(400);
    const swapped = link.replace(encodeURIComponent(await idOf("fan@example.com")), await idOf("free@example.com"));
    expect((await offRoute(new Request(swapped, { method: "POST" }))).status).toBe(400);
    expect(await state()).toBe(true);
    const oneClick = new Request(link, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
    expect((await offRoute(oneClick)).status).toBe(200);
    expect(await state()).toBe(false);
    await postSignal();
    await sendSignalEmails();
    expect(sent).toHaveLength(1);
  });

  it("passes the repeat key to the email company", async () => {
    sender.mockRestore();
    const { env } = await import("@/server/env");
    const values = env();
    const before = { ...values };
    Object.assign(values, { EMAIL_TRANSPORT: "resend", EMAIL_API_KEY: "test", EMAIL_FROM: "a@example.com" });
    const calls = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({}));
    vi.stubGlobal("fetch", calls);
    try {
      await mail.sendEmail({ to: "x@example.com", subject: "s", text: "t", idempotencyKey: "signal/1/u" });
    } finally {
      Object.assign(values, before);
    }
    expect((calls.mock.calls[0][1].headers as Record<string, string>)["idempotency-key"]).toBe("signal/1/u");
  });
});

describe("trade breakdowns", () => {
  const text = { title: "A clean flag", plan: "HIDDEN-PLAN", whatHappened: "HIDDEN-STORY", takeaway: "HIDDEN-LESSON", lessonSlug: "breakouts-and-retests" };
  const write = (signalId: string, change: object = {}, cookie = admin) => saveRoute(postForm("/", { signalId, ...text, ...change }, cookie));
  const list = async (cookie = "") => (await (await breakdownsRoute(get("/", cookie))).json()) as BreakdownsResponse;
  const one = async (signalId: string, cookie = "") => oneBreakdown(get("/", cookie), { params: Promise.resolve({ signalId }) });
  const finished = async () => {
    const { id, at } = await postSignal();
    await runToTp3(at);
    return id;
  };

  it("need an admin and a finished signal", async () => {
    const { id } = await postSignal();
    expect((await write(id)).status).toBe(409);
    expect((await write(randomUUID())).status).toBe(404);
    expect((await write(id, {}, fan)).status).toBe(403);
    expect((await write(id, {}, "")).status).toBe(401);
    expect((await list()).breakdowns).toEqual([]);
  });

  it("show the latest to everyone and the rest to PRO", async () => {
    const first = await finished();
    const second = await finished();
    await write(first, { title: "First" });
    await write(second, { title: "Second", lessonSlug: "" });
    const { breakdowns } = await list();
    expect(breakdowns.map((b) => [b.title, b.locked])).toEqual([["Second", false], ["First", true]]);
    expect(breakdowns[0]).toMatchObject({ plan: "HIDDEN-PLAN", lessonSlug: null, signal: { id: second, resultAfterFees: expect.any(Number) } });
    expect(JSON.stringify(breakdowns[1])).not.toMatch(/HIDDEN|breakouts/);
    for (const cookie of ["", free]) {
      expect(await (await one(first, cookie)).text()).not.toContain("HIDDEN");
      expect((await list(cookie)).breakdowns[1].locked).toBe(true);
    }
    for (const cookie of [fan, admin]) expect((await list(cookie)).breakdowns.every((b) => !b.locked)).toBe(true);

    // Changing an old one does not make it the latest.
    await write(first, { title: "First, better" });
    expect((await list()).breakdowns.map((b) => b.title)).toEqual(["Second", "First, better"]);
    expect(((await (await one(first, fan)).json()).breakdown as FullBreakdown).signal.id).toBe(first);

    expect((await removeRoute(postForm("/", { signalId: second }, admin))).status).toBe(400);
    expect((await removeRoute(postForm("/", { signalId: second, confirm: "yes" }, admin))).status).toBe(303);
    expect((await list()).breakdowns.map((b) => b.locked)).toEqual([false]);
    expect((await one(second)).status).toBe(404);
    expect(await getDb().$count(signals, eq(signals.id, second))).toBe(1);
  });

  it("disappear with the signals switch", async () => {
    const id = await finished();
    await write(id);
    await setFlag("test", "public_signals", false);
    expect((await breakdownsRoute(get("/"))).status).toBe(404);
    expect((await one(id)).status).toBe(404);
  });
});
