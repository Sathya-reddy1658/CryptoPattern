import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { adminSessions, journalTrades, paperTrades, rateLimits, sessions, users } from "@/db/schema";
import { config as proxyConfig, proxy } from "@/proxy";
import { createWorld, idOf, PRO_TEXT, SECRET_ENTRY, world } from "./assistant-world";
import { ADMIN_PAGES, DOORS, type Access } from "./doors";
import { FakeMarket } from "./market";
import { captureEmails, SITE, signIn, signInAdmin } from "./setup";

const at = vi.hoisted(() => ({ cookie: "" }));
vi.mock("@/server/assistant/model", async (original) => ({ ...(await original<object>()), chatModel: () => world.model }));
// Outside a real build this reads all 400 pages again for every picture. Once is enough here.
vi.mock("@/lib/seo/share", async (original) => {
  const real = await original<typeof import("@/lib/seo/share")>();
  let pages: ReturnType<typeof real.sharePages> | undefined;
  return { ...real, sharePages: () => (pages ??= real.sharePages()) };
});
// Drawing needs files this test world cuts off. What matters here: which page is asked for, and by whom.
vi.mock("@/lib/seo/share-image", () => ({ drawShareImage: (page: object) => new Response(JSON.stringify(page), { headers: { "content-type": "image/png" } }) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: at.cookie }) }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.stubEnv("GOOGLE_CLIENT_ID", "test-client");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
createWorld();

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
const METHODS = ["GET", "HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE"];
const ROOT = path.resolve(import.meta.dirname, "..");
const filesIn = (folder: string) => readdirSync(path.join(ROOT, folder), { recursive: true, encoding: "utf8" }).map((f) => path.join(folder, f));
/** "app/(site)/api/plan/route.ts" is /api/plan. */
const addressOf = (file: string) => `/${path.dirname(file).split(path.sep).slice(1).filter((p) => !/^\(.*\)$/.test(p)).join("/")}`;
const appFiles = filesIn("app");
const routeFiles = appFiles.filter((f) => /(^|\/)route\.[cm]?[jt]sx?$/.test(f));
const adminPages = appFiles.filter((f) => /(^|\/)page\.[cm]?[jt]sx?$/.test(f) && /^\/admin(\/|$)/.test(addressOf(f)));

const handlers: Record<string, Handler> = {};
const pages: Record<string, (props: object) => Promise<unknown>> = {};

/** `other` is a second free account. `half` is an admin before the code from the phone, `fresh` one who never set it up. */
const cookies = { guest: "", free: "", other: "", pro: "", half: "", fresh: "", admin: "" };
type Role = keyof typeof cookies;
const ROLES = Object.keys(cookies) as Role[];
const params: Record<string, string> = {};
let proTrade: string;
let paperTrade: string;
const market = new FakeMarket();
let savedTrade: typeof journalTrades.$inferSelect;
let savedPaper: typeof paperTrades.$inferSelect;
let savedSessions: (typeof sessions.$inferSelect)[];
let savedSteps: (typeof adminSessions.$inferSelect)[];

beforeAll(async () => {
  for (const file of routeFiles) {
    const exported = (await import(path.join(ROOT, file))) as Record<string, Handler>;
    for (const method of METHODS) if (exported[method]) handlers[`${method} ${addressOf(file)}`] = exported[method];
  }
  for (const file of adminPages) pages[addressOf(file)] = ((await import(path.join(ROOT, file))) as { default: (typeof pages)[string] }).default;

  const emails = captureEmails();
  cookies.guest = world.guest;
  cookies.free = world.free;
  cookies.pro = world.pro;
  cookies.other = await signIn(emails, "other@example.com");
  cookies.fresh = await signIn(emails, "fresh@example.com");
  await getDb().update(users).set({ role: "admin" }).where(eq(users.email, "fresh@example.com"));
  cookies.admin = (await signInAdmin(emails, "owner@example.com")).cookie;
  cookies.half = await signIn(emails, "owner@example.com");

  market.prices = { BTCUSDT: [[0, 100]], ETHUSDT: [[0, 10]] };
  market.install();
  proTrade = (await getDb().select().from(journalTrades))[0].id;
  paperTrade = randomUUID();
  const order = { symbol: "BTCUSDT", side: "long", type: "limit", price: "50", margin: "1234.56", leverage: 1, stop: null, targets: [], trail: false, signalId: null, setup: "PAPERMARK" };
  const placed = await handlers["PUT /api/paper/trades/[id]"](request("PUT", `/api/paper/trades/${paperTrade}`, cookies.pro, JSON.stringify(order)), { params: Promise.resolve({ id: paperTrade }) });
  expect(placed.status).toBe(200);
  [savedTrade] = await getDb().select().from(journalTrades);
  [savedPaper] = await getDb().select().from(paperTrades);
  savedSessions = await getDb().select().from(sessions);
  savedSteps = await getDb().select().from(adminSessions);
}, 60_000);
beforeEach(() => market.install());

const TYPE = { json: "application/json", form: "application/x-www-form-urlencoded", report: "application/csp-report", none: "" };
function request(method: string, address: string, cookie: string, body?: string, headers: Record<string, string> = { origin: SITE, "content-type": TYPE.json }) {
  return new Request(SITE + address, { method, headers: { cookie, ...headers }, ...(body !== undefined && { body }) });
}

const parts = (name: string) => name.split(" ") as [string, string];
const paramsFor = (address: string): Record<string, string> =>
  address.includes("/journal/") ? { id: proTrade } : address.includes("/paper/") ? { id: paperTrade } : { id: world.locked, signalId: world.locked, slug: "perpetuals-and-funding", file: "bull-flag.svg" };

/** Knocks once. What the knock before it did (signed out, deleted its own record, used up a limit) is put back first. */
async function knock(name: string, who: Role | "nobody", { body, headers, cron }: { body?: string; headers?: Record<string, string>; cron?: string } = {}) {
  const [method, address] = parts(name);
  const door = DOORS[name];
  await getDb().delete(rateLimits);
  await getDb().insert(sessions).values(savedSessions).onConflictDoNothing();
  await getDb().insert(adminSessions).values(savedSteps).onConflictDoNothing();
  await getDb().insert(journalTrades).values(savedTrade).onConflictDoNothing();
  await getDb().insert(paperTrades).values(savedPaper).onConflictDoUpdate({ target: [paperTrades.userId, paperTrades.id], set: savedPaper });
  const given = paramsFor(address);
  const filled = address.replace("[...unknown]", "no-such-route").replace("[...path]", "en.png").replace(/\[(\w+)\]/g, (_, key: string) => given[key]);
  const usual: Record<string, string> = method === "GET" ? {} : { origin: SITE, ...(door.takes !== "none" && { "content-type": TYPE[door.takes] }) };
  const sent = method === "GET" || door.takes === "none" ? undefined : (body ?? (door.takes === "form" ? "" : "{}"));
  const response = await handlers[name](
    request(method, filled + (door.query ? `?${door.query}` : ""), who === "nobody" ? "" : cookies[who], sent, { ...usual, ...headers, ...(cron && { authorization: `Bearer ${cron}` }) }),
    { params: Promise.resolve(address.includes("[...path]") ? ({ path: ["en.png"] } as never) : given) },
  );
  return { status: response.status, headers: response.headers, text: await response.text() };
}

/** What this visitor must get: a refusal with this status, or null for "may come in". */
function refusal(access: Access, who: Role): number | null {
  const isAdmin = who === "half" || who === "fresh" || who === "admin";
  if (access === "open") return null;
  if (access === "cron") return 404;
  if (who === "guest") return 401;
  if (access === "signed-in" || access === "owner") return null;
  if (access === "pro") return who === "pro" || who === "admin" ? null : 403;
  if (access === "admin-role") return isAdmin ? null : 403;
  return who === "admin" ? null : 403;
}

const doors = Object.entries(DOORS);
const writes = doors.filter(([name]) => !name.startsWith("GET "));
/** The person with the most rights, so that only the thing being tested can refuse them. */
const top = (): Role => "admin";

describe("the list", () => {
  it("has every route, method and admin page, and nothing that is gone", () => {
    expect(Object.keys(handlers).sort(), "add new routes to tests/doors.ts").toEqual(Object.keys(DOORS).sort());
    expect(Object.keys(pages).sort(), "add new admin pages to tests/doors.ts").toEqual(Object.keys(ADMIN_PAGES).sort());
  });

  it("is complete: there is no other kind of door", () => {
    const code = ["app", "components", "lib", "server"].flatMap(filesIn).filter((f) => /\.[cm]?[jt]sx?$/.test(f));
    expect(code.length).toBeGreaterThan(100);
    // Each server action is an address anyone can call. If one is ever needed, it belongs on the list too.
    expect(code.filter((f) => /^\s*["']use server["']/m.test(readFileSync(path.join(ROOT, f), "utf8")))).toEqual([]);
    expect(readdirSync(ROOT).filter((f) => ["pages", "src", "middleware.ts"].includes(f))).toEqual([]);
  });
});

describe("who may come in", () => {
  it.each(doors)("%s", async (name, door) => {
    for (const who of ROLES) {
      const { status, text } = await knock(name, who);
      const expected = refusal(door.access, who);
      if (expected !== null) expect(status, `${who}: ${text}`).toBe(expected);
      else {
        expect(status, `${who}: ${text}`).toBeLessThan(500);
        // Consent is asked of everyone, whoever they are.
        if (!text.includes("CONSENT_REQUIRED")) expect([401, 403], `${who}: ${text}`).not.toContain(status);
      }
      if (door.access === "pro" && expected === 403) expect(text).toContain("PRO_REQUIRED");
    }
    const { status } = await knock(name, "nobody", { headers: { cookie: "better-auth.session_token=made-up.made-up" } });
    const asGuest = refusal(door.access, "guest");
    if (asGuest !== null) expect(status, "a made-up session").toBe(asGuest);
  });

  it("scheduled jobs run only with the right secret", async () => {
    for (const [name, door] of doors.filter(([, d]) => d.access === "cron")) {
      expect(door.takes).toBe("none");
      expect((await knock(name, "admin", { cron: "wrong" })).status).toBe(404);
      expect((await knock(name, "nobody", { cron: process.env.CRON_SECRET })).status).toBe(200);
    }
  });

  it("input that needs PRO is refused on routes that are open to every account", async () => {
    for (const [name, door] of doors.filter(([, d]) => d.proInput)) {
      const body = JSON.stringify(door.proInput);
      for (const who of ["free", "other"] as const) expect(await knock(name, who, { body }), name).toMatchObject({ status: 403, text: expect.stringContaining("PRO_REQUIRED") });
      expect((await knock(name, "pro", { body })).status, name).toBe(200);
    }
  });
});

describe("what comes out", () => {
  it("another person's data, PRO text and locked numbers are in no answer to the wrong person", async () => {
    const SECRETS: Record<string, Role[]> = {
      [PRO_TEXT]: ["pro", "admin"],
      [SECRET_ENTRY]: ["pro", "admin"],
      NOTEFROMJOURNAL: ["pro"],
      PAPERMARK: ["pro"],
      "pro@example.com": ["pro"],
    };
    const seen = new Set<string>();
    for (const [name] of doors.filter(([n]) => n.startsWith("GET ")))
      for (const who of ROLES) {
        const { text } = await knock(name, who);
        for (const [secret, allowed] of Object.entries(SECRETS))
          if (text.includes(secret)) {
            expect(allowed, `${name} shows ${secret} to ${who}`).toContain(who);
            seen.add(secret);
          }
      }
    // If the right person cannot see one either, this test would prove nothing.
    expect([...seen].sort()).toEqual(Object.keys(SECRETS).sort());
  });

  it("a record in the address is out of reach for everyone but its owner", async () => {
    const owner = await idOf("pro@example.com");
    const rows = async () => [
      await getDb().select().from(journalTrades).where(and(eq(journalTrades.userId, owner), eq(journalTrades.id, proTrade))),
      await getDb().select().from(paperTrades).where(and(eq(paperTrades.userId, owner), eq(paperTrades.id, paperTrade))),
    ];
    await knock("GET /api/plan", "guest");
    const before = await rows();
    expect(before.map((r) => r.length)).toEqual([1, 1]);
    const trade = { market: "BTC", direction: "long", openedAt: "2026-12-07T04:00:00.000Z", closedAt: null, entry: "1", exit: null, stop: null, amount: null, fees: null, setup: null, mistakes: [], note: "TAKEN", signalId: null };
    const order = { symbol: "BTCUSDT", side: "long", type: "limit", price: "40", margin: "10", leverage: 1, stop: null, targets: [], trail: false, signalId: null, setup: "TAKEN" };
    const INPUT: Record<string, object> = {
      "PUT /api/journal/[id]": trade,
      "PUT /api/paper/trades/[id]": order,
      "PATCH /api/paper/trades/[id]": { price: "45" },
      "POST /api/paper/trades/[id]/close": { percent: 100, actionId: randomUUID() },
    };
    const owned = doors.filter(([, d]) => d.access === "owner");
    expect(owned.filter(([, d]) => d.takes === "json").map(([n]) => n).sort()).toEqual(Object.keys(INPUT).sort());
    for (const [name] of owned)
      for (const who of ["guest", "other", "admin"] as const) {
        const { status, text } = await knock(name, who, { body: INPUT[name] && JSON.stringify(INPUT[name]) });
        expect(status, `${name} as ${who}: ${text}`).not.toBe(500);
        expect(text).not.toMatch(/NOTEFROMJOURNAL|PAPERMARK/);
        expect(await rows(), `${name} as ${who}`).toEqual(before);
      }
  });

  it("every answer has the strictest browser rules, and nothing is stored on the way, except the few answers that are the same for everyone", async () => {
    for (const [name, door] of doors) {
      if (door.picture) {
        const [guest, pro] = [await knock(name, "guest"), await knock(name, "pro")];
        expect([guest.status, guest.headers.get("content-type"), guest.headers.get("set-cookie")], name).toEqual([200, "image/png", null]);
        expect(pro.text === guest.text, name).toBe(true);
        continue;
      }
      const answers = await Promise.all((["guest", "pro"] as const).map(async (who) => ({ who, ...(await knock(name, who)) })));
      for (const { status, headers, who } of answers)
        if (door.cached) expect([status, headers.get("cache-control")], name).toEqual([200, expect.stringMatching(/^public, /)]);
        else expect(headers.get("cache-control"), `${name} as ${who}`).toBe("no-store");
      for (const { headers } of answers) {
        const policy = headers.get("content-security-policy") ?? "";
        const isPage = headers.get("content-type")?.startsWith("text/html");
        expect(policy, name).toMatch(/^default-src 'none'; /);
        expect(policy, name).toContain("frame-ancestors 'none'");
        if (!isPage) expect(policy, name).toBe("default-src 'none'; frame-ancestors 'none'");
      }
      if (door.cached) {
        const [guest, pro] = answers.map((a) => a.text.replace(/"(checkedAt|at|updatedAt|serverTime)":("[^"]*"|\d+)/g, ""));
        expect(pro, name).toBe(guest);
        expect(answers[0].headers.get("set-cookie"), name).toBeNull();
      }
    }
  });
});

describe("what goes in", () => {
  it.each(writes)("%s", async (name, door) => {
    const from = (headers: Record<string, string>) => knock(name, top(), { headers });
    for (const headers of [{ origin: "https://evil.example" }, { origin: "null" }, { origin: "https://localhost.evil.example:3100" }] as Record<string, string>[])
      expect(await from(headers), JSON.stringify(headers)).toMatchObject({ status: 403, text: expect.stringMatching(/another site|admin panel/) });
    const [method, address] = parts(name);
    const given = paramsFor(address);
    const noOrigin = request(method, address.replace(/[[\].]/g, ""), cookies[top()], undefined, { "sec-fetch-site": "cross-site" });
    expect((await handlers[name](noOrigin, { params: Promise.resolve(given) })).status, "no Origin, but the browser says cross-site").toBe(403);
    if (door.access === "admin" || door.access === "admin-role") {
      const bare = request(method, address, cookies[top()], "", { "content-type": TYPE.form });
      expect((await handlers[name](bare, { params: Promise.resolve(given) })).status, "an admin form that does not say where it comes from").toBe(403);
    }

    if (door.takes === "none") return;
    for (const type of ["text/plain", "multipart/form-data; boundary=x", door.takes === "form" ? TYPE.json : TYPE.form])
      expect((await from({ "content-type": type })).status, type).toBe(415);
    const big = door.takes === "form" ? `x=${"x".repeat(40_000)}` : JSON.stringify({ x: "x".repeat(40_000) });
    expect((await knock(name, top(), { body: big })).status, "a body of 40 KB").toBe(413);
  });
});

describe("admin pages", () => {
  it("need no scripts, except the one that is allowed them", () => {
    const withScripts = filesIn("app/admin").filter((f) => /\.tsx?$/.test(f) && /^\s*["']use client["']/m.test(readFileSync(path.join(ROOT, f), "utf8")));
    expect(withScripts).toEqual(["app/admin/signals/new/form.tsx"]);
  });

  const LOGIN = { guest: "/admin/login", free: "/admin/login?notadmin=1", other: "/admin/login?notadmin=1", pro: "/admin/login?notadmin=1" };
  const HOME = { ...LOGIN, fresh: "/admin/setup", half: "/admin/verify", admin: "/admin" };
  const MAY = { open: ROLES, setup: ["fresh"], verify: ["half"], admin: ["admin"] };

  it.each(Object.entries(ADMIN_PAGES))("%s", async (address, step) => {
    const filled = address.replace("[id]", world.locked);
    expect(proxyConfig.matcher).toEqual(["/admin", "/admin/:path*"]);
    for (const who of ROLES) {
      at.cookie = cookies[who];
      const props = { params: Promise.resolve({ id: world.locked }), searchParams: Promise.resolve({}) };
      // The page itself, as if proxy.ts did not exist.
      const got = await pages[address](props).then(() => "in", (error: Error) => error.message);
      const viaProxy = await proxy(new NextRequest(SITE + filled, { headers: { cookie: cookies[who] } }));
      const wanted = (MAY[step] as Role[]).includes(who) ? "in" : `REDIRECT ${HOME[who]}`;
      expect(got, who).toBe(wanted);
      expect(viaProxy.headers.get("location"), `${who}, proxy`).toBe(wanted === "in" ? null : SITE + HOME[who]);
      if (wanted === "in") expect(viaProxy.headers.get("content-security-policy")).toContain(address === "/admin/signals/new" ? "script-src 'self' 'unsafe-inline';" : "script-src 'none';");
    }
  });
});
