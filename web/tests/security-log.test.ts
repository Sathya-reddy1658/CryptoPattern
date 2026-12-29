import { and, eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as deleteRoute } from "@/app/api/account/delete/route";
import { POST as signOutAll } from "@/app/api/account/sign-out-all/route";
import { POST as mfaRoute } from "@/app/api/admin/auth/mfa/route";
import { POST as adminSendCode } from "@/app/api/admin/auth/send-code/route";
import { POST as flagRoute } from "@/app/api/admin/flags/route";
import { POST as grantRoute } from "@/app/api/admin/pro/grant/route";
import { POST as settingsRoute } from "@/app/api/admin/settings/route";
import { POST as exportRoute } from "@/app/api/admin/waitlist/export/route";
import { POST as sendCode } from "@/app/api/auth/email/send-code/route";
import { POST as emailSignIn } from "@/app/api/auth/email/sign-in/route";
import { GET as sessionRoute } from "@/app/api/auth/session/route";
import { GET as cleanupRoute } from "@/app/api/cron/cleanup/route";
import { getDb } from "@/db/client";
import { adminMfa, adminSessions, entitlements, featureFlags, jobClaims, rateLimits, securityEvents, sessions, settings, users } from "@/db/schema";
import { proxy } from "@/proxy";
import { noteProblem } from "@/server/assistant/spend";
import { setFlag } from "@/server/flags";
import { hidden, record, securityOverview, type SecurityEvent } from "@/server/security/log";
import { alertEmails, captureEmails, createTestDatabase, get, post, postForm, requestCode, signIn, signInAdmin, SITE, totp } from "./setup";

createTestDatabase();
let emails: string[];
let admin: Awaited<ReturnType<typeof signInAdmin>>;
beforeAll(async () => {
  emails = captureEmails();
  admin = await signInAdmin(emails);
  await vi.waitFor(() => expect(alertEmails).toHaveLength(1));
});
beforeEach(async () => {
  for (const table of [rateLimits, securityEvents, jobClaims, featureFlags, settings, entitlements]) await getDb().delete(table);
  await getDb().update(adminMfa).set({ lockedUntil: null, failedCount: 0, lastUsedStep: 0 });
  await codeAge(0);
  alertEmails.length = 0;
});

/** Makes the admin's last code this many hours old. */
const codeAge = (hours: number) =>
  getDb().insert(adminSessions).values({ sessionId: admin.user.sessionId, expiresAt: new Date(Date.now() + (12 - hours) * 3_600_000) }).onConflictDoUpdate({ target: adminSessions.sessionId, set: { expiresAt: new Date(Date.now() + (12 - hours) * 3_600_000) } });
const saved = (kind: SecurityEvent) => getDb().select().from(securityEvents).where(eq(securityEvents.kind, kind));
/** Events are saved just after the answer. */
const wait = (kind: SecurityEvent, n = 1) => vi.waitFor(async () => { const rows = await saved(kind); expect(rows, kind).toHaveLength(n); return rows; }, 3000);
const tryCode = (email: string, code: string, more = {}) => emailSignIn(post("/api/auth/email/sign-in", { email, code, ageConfirmed: true, privacyAccepted: true, ...more }));
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

describe("the security log", () => {
  it("has every kind of refusal, and nothing readable about a person", async () => {
    vi.stubEnv("VERCEL", "1");
    const from = (req: Request) => { req.headers.set("x-vercel-forwarded-for", "203.0.113.77"); return req; };
    const free = await signIn(emails, "ann@example.com");

    const code = await requestCode(emails, "ann@example.com");
    await emailSignIn(from(post("/", { email: "ann@example.com", code: wrong(code) })));
    for (let i = 0; i < 7; i++) await sendCode(post("/", { email: "flood@example.com" }));
    await flagRoute(from(postForm("/api/admin/flags", {}, free)));
    await proxy(new NextRequest(`${SITE}/admin/pro?email=ann@example.com`, { headers: { cookie: free } }));
    await cleanupRoute(new Request(`${SITE}/api/cron/cleanup`, { headers: { authorization: "Bearer guess" } }));
    await sendCode(post("/api/auth/email/send-code", { email: "x@example.com" }, "", "https://evil.example"));
    await grantRoute(new Request(`${SITE}/api/admin/pro/grant?x=secret`, { method: "POST", headers: { cookie: admin.cookie } }));
    await mfaRoute(postForm("/", { code: "abc" }, admin.cookie));
    await getDb().delete(adminSessions);
    await mfaRoute(postForm("/", { code: await totp(admin.key) }, admin.cookie));
    await noteProblem("daily-stop");
    await noteProblem("daily-stop");

    const [bad] = await wait("wrong-code");
    expect(bad).toMatchObject({ account: hidden("account", "email:ann@example.com"), address: hidden("address", "203.0.113.77"), detail: {} });
    expect((await wait("codes-too-often"))[0].detail).toEqual({ limit: "send-code" });
    const refused = await wait("access-refused", 3);
    expect(refused.map((r) => r.detail.door).sort()).toEqual(["admin", "admin", "scheduled job"]);
    expect((await wait("cross-site", 2)).map((r) => r.detail.page).sort()).toEqual(["/api/admin/pro/grant", "/api/auth/email/send-code"]);
    await wait("second-step-failed");
    expect((await wait("admin-sign-in"))[0].detail).toEqual({ how: "app code" });
    await wait("assistant-stop");
    vi.stubEnv("VERCEL", "");

    const all = JSON.stringify(await getDb().select().from(securityEvents));
    for (const secret of ["@", "203.0.113", code, "guess", "abc", "secret", admin.user.id, free.split("=")[1]]) expect(all).not.toContain(secret);
  });

  it("notes a limit once per person and period, not every try", async () => {
    // One request makes the counters. Then the one for this address is set to its limit of 60.
    await adminSendCode(postForm("/", { email: "first@example.com" }));
    await getDb().update(rateLimits).set({ count: 60 });
    for (let i = 0; i < 4; i++) expect((await adminSendCode(postForm("/", { email: `p${i}@example.com` }))).status).toBe(429);
    const [one] = await wait("limit-hit");
    expect(one.detail).toEqual({ limit: "send-code-ip" });
    expect(one.address).toBeNull();
  });

  it("never breaks the request it belongs to", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await getDb().execute(sql`alter table security_events rename to away`);
    try {
      expect((await tryCode("ann@example.com", "123456")).status).toBe(400);
      await vi.waitFor(() => expect(error).toHaveBeenCalledWith("Security event not saved:", "wrong-code", expect.any(String)));
    } finally {
      await getDb().execute(sql`alter table away rename to security_events`);
      error.mockRestore();
    }
  });

  it("is kept for a year, then removed", async () => {
    const old = (days: number) => ({ kind: "wrong-code", detail: { days }, at: new Date(Date.now() - days * 86_400_000) });
    await getDb().insert(securityEvents).values([old(364), old(366)]);
    const response = await cleanupRoute(new Request(SITE, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }));
    expect(response.status).toBe(200);
    expect((await saved("wrong-code")).map((e) => e.detail)).toEqual([{ days: 364 }]);
  });

  it("counts for the admin page", async () => {
    const old = (days: number) => ({ kind: "cross-site", detail: {}, at: new Date(Date.now() - days * 86_400_000) });
    await getDb().insert(securityEvents).values([old(0), old(3), old(20), old(40)]);
    const { counts, latest } = await securityOverview();
    expect(counts.find((c) => c.kind === "cross-site")).toMatchObject({ day: 1, week: 2, month: 3 });
    expect(counts.find((c) => c.kind === "limit-hit")).toMatchObject({ day: 0, week: 0, month: 0 });
    expect(latest).toHaveLength(4);
  });
});

describe("emails to the owner", () => {
  it("come for an admin sign-in, at most once an hour, to admins only", async () => {
    await record({ kind: "admin-sign-in" });
    await record({ kind: "admin-sign-in" });
    expect(alertEmails).toHaveLength(1);
    expect(alertEmails[0]).toMatch(/^\[email to owner@example\.com\] .*Someone signed in to the admin panel/);
    await getDb().update(jobClaims).set({ claimedAt: sql`now() - interval '61 minutes'` });
    await record({ kind: "admin-sign-in" });
    expect(alertEmails).toHaveLength(2);
  });

  it("come when the second step is locked", async () => {
    for (let i = 0; i < 5; i++) await mfaRoute(postForm("/", { code: "wrong" }, admin.cookie));
    await wait("second-step-locked");
    await wait("second-step-failed", 4);
    await vi.waitFor(() => expect(alertEmails).toHaveLength(1));
    expect(alertEmails[0]).toContain("locked for 15 minutes");
    // Locked means locked, for the right code too.
    expect((await mfaRoute(postForm("/", { code: await totp(admin.key) }, admin.cookie))).status).toBe(429);
  });

  it("come for a sharp rise in failures, not for the usual number", async () => {
    const rows = (n: number, hoursAgo: number) => Array.from({ length: n }, () => ({ kind: "wrong-code", detail: {}, at: new Date(Date.now() - hoursAgo * 3_600_000) }));
    await getDb().insert(securityEvents).values(rows(18, 0.5));
    await record({ kind: "wrong-code" });
    expect(alertEmails).toHaveLength(0);
    // A busy week: 10 an hour is usual, so 20 is no news.
    await getDb().insert(securityEvents).values(rows(1680, 48));
    await record({ kind: "wrong-code" });
    expect(alertEmails).toHaveLength(0);
    await getDb().delete(securityEvents).where(and(eq(securityEvents.kind, "wrong-code"), sql`${securityEvents.at} < now() - interval '1 day'`));
    await record({ kind: "script-blocked" });
    expect(alertEmails).toHaveLength(0);
    await record({ kind: "limit-hit" });
    await record({ kind: "limit-hit" });
    expect(alertEmails).toHaveLength(1);
    expect(alertEmails[0]).toContain("Many more refused tries");
  });
});

describe("accounts", () => {
  const signedIn = async (cookie: string) => (await (await sessionRoute(get("/", cookie))).json()).signedIn;

  it("signs out everywhere, and only that person", async () => {
    const [phone, laptop, other] = [await signIn(emails, "many@example.com"), await signIn(emails, "many@example.com"), await signIn(emails, "bob@example.com")];
    const response = await signOutAll(post("/", {}, phone));
    expect(await response.json()).toEqual({ signedOut: true });
    expect(response.headers.getSetCookie().join()).toMatch(/session_token=;.*Max-Age=0/);
    expect([await signedIn(phone), await signedIn(laptop), await signedIn(other)]).toEqual([false, false, true]);
  });

  it("ends every session when the account is deleted", async () => {
    const [phone, laptop] = [await signIn(emails, "gone@example.com"), await signIn(emails, "gone@example.com")];
    const before = await getDb().$count(sessions);
    expect((await deleteRoute(post("/", { confirm: true }, phone))).status).toBe(200);
    expect([await signedIn(phone), await signedIn(laptop)]).toEqual([false, false]);
    expect(await getDb().$count(sessions)).toBe(before - 2);
  });

  it("answers the same when a code is asked for, whether or not the account exists", async () => {
    await signIn(emails, "known@example.com");
    for (const ask of [(email: string) => sendCode(post("/", { email })), (email: string) => adminSendCode(postForm("/", { email }))]) {
      const seen = async (email: string) => {
        emails.length = 0;
        const r = await ask(email);
        return { status: r.status, headers: [...r.headers], body: await r.text(), sent: emails.map((e) => e.replaceAll(email, "").replace(/\d{6}/g, "")) };
      };
      const known = await seen("known@example.com");
      expect(known.sent).toHaveLength(1);
      expect(await seen("nobody@example.com")).toEqual(known);
      expect(await seen("owner@example.com")).toEqual(known);
    }
  });

  it("believes our own address only, whatever the visitor claims", async () => {
    const claim = (origin: string, headers = {}) =>
      sendCode(new Request(`${SITE}/api/auth/email/send-code`, { method: "POST", headers: { "content-type": "application/json", origin, ...headers }, body: JSON.stringify({ email: "o@example.com" }) }));
    const evil = "https://evil.example";
    expect((await claim(evil, { host: "evil.example", "x-forwarded-host": "evil.example" })).status).toBe(403);
    expect((await claim(SITE.replace("http:", "https:"))).status).toBe(403);
    expect((await claim(SITE)).status).toBe(200);

    vi.stubEnv("VERCEL_URL", "cp-abc.vercel.app");
    expect((await claim("https://cp-abc.vercel.app")).status).toBe(403);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await claim("https://cp-abc.vercel.app")).status).toBe(200);
    expect((await claim("https://cp-other.vercel.app")).status).toBe(403);
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("VERCEL_URL", "");
  });
});

describe("a code from the last hour", () => {
  const actions = {
    "giving PRO": () => grantRoute(postForm("/", { email: "ann@example.com", days: "30" }, admin.cookie)),
    "the waiting list": () => exportRoute(postForm("/", {}, admin.cookie)),
    "a switch": () => flagRoute(postForm("/", { key: "sign_ups", enabled: "false" }, admin.cookie)),
    "a setting": () => settingsRoute(postForm("/", { free_active_signals: "5" }, admin.cookie)),
  };
  it.each(Object.entries(actions))("is needed for %s", async (_name, act) => {
    await signIn(emails, "ann@example.com");
    const changed = async () => [await getDb().$count(entitlements), await getDb().$count(featureFlags), await getDb().$count(settings)];
    const before = await changed();
    await codeAge(1.01);
    const refused = await act();
    const text = await refused.text();
    expect(refused.status).toBe(403);
    expect(text).toContain("Nothing was changed");
    expect(await changed()).toEqual(before);

    const page = /name="next" value="([^"]+)"/.exec(text)![1];
    const back = await mfaRoute(postForm("/", { code: await totp(admin.key), next: page }, admin.cookie));
    expect([back.status, back.headers.get("location")]).toEqual([303, page]);
    expect([200, 303]).toContain((await act()).status);
    // Confirming again is not a new sign-in.
    expect(await saved("admin-sign-in")).toEqual([]);
  });

  it("can only send the admin back to our own pages", async () => {
    const response = await mfaRoute(postForm("/", { code: await totp(admin.key), next: "https://evil.example" }, admin.cookie));
    expect(response.status).toBe(400);
  });
});

describe("the switch for new accounts", () => {
  it("stops new ones, and lets everyone else in", async () => {
    await signIn(emails, "member@example.com");
    await setFlag("test", "sign_ups", false);
    const code = await requestCode(emails, "newcomer@example.com");
    const response = await tryCode("newcomer@example.com", code);
    expect(response.status).toBe(503);
    expect((await response.json()).error).toEqual({ code: "SWITCHED_OFF", message: expect.stringContaining("you can still sign in") });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await getDb().$count(users, eq(users.email, "newcomer@example.com"))).toBe(0);
    await signIn(emails, "member@example.com");
    await setFlag("test", "sign_ups", true);
    await signIn(emails, "newcomer@example.com");
  });
});
