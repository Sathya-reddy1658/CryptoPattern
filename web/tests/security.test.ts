import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as reportRoute } from "@/app/api/security/csp-report/route";
import { getDb } from "@/db/client";
import { rateLimits, securityEvents } from "@/db/schema";
import { hitRateLimit } from "@/server/rate-limit";
import { readReport } from "@/server/security/csp-report";
import { adminCsp, BASE_HEADERS, OWN_SITE_ONLY, SITE_CSP } from "@/server/security-headers";
import { createTestDatabase, SITE } from "./setup";

createTestDatabase();
beforeEach(async () => {
  for (const table of [rateLimits, securityEvents]) await getDb().delete(table);
});
const events = () => getDb().select().from(securityEvents).where(eq(securityEvents.kind, "script-blocked"));

describe("browser rules", () => {
  const rules = (policy: string) => Object.fromEntries(policy.split("; ").map((r) => [r.split(" ")[0], r.split(" ").slice(1).join(" ")]));

  it("holds on public and admin pages", () => {
    const all = {
      "default-src": "'self'",
      "object-src": "'none'",
      "base-uri": "'none'",
      "script-src-attr": "'none'",
      "manifest-src": "'self'",
      "media-src": "'self'",
      "form-action": "'self'",
      "frame-ancestors": "'none'",
    };
    const reports = { "report-uri": "/api/security/csp-report" };
    expect(rules(SITE_CSP)).toMatchObject({ ...all, ...reports, "script-src": "'self' 'unsafe-inline'" });
    expect(rules(adminCsp("/admin/signals/new"))).toMatchObject({ ...all, ...reports, "script-src": "'self' 'unsafe-inline'", "connect-src": "'self'" });
    for (const path of ["/admin", "/admin/flags", "/admin/login", "/admin/signals", "/admin/signals/new/x"])
      expect(rules(adminCsp(path)), path).toMatchObject({ ...all, "script-src": "'none'", "connect-src": "'none'" });
    const sent = Object.fromEntries(BASE_HEADERS.map((h) => [h.key, h.value]));
    expect(sent["Strict-Transport-Security"]).not.toContain("preload");
  });

  it("lets other sites show the share pictures only", () => {
    const covers = (path: string) => new RegExp(`^${OWN_SITE_ONLY.source}$`).test(path);
    for (const path of ["/", "/academy/what-is-crypto", "/api/plan", "/admin", "/ogre", "/academy/og/x.png"]) expect(covers(path), path).toBe(true);
    for (const path of ["/opengraph-image", "/academy/x/opengraph-image-1abc", "/hinglish/twitter-image.png", "/og/home.png", "/og/hinglish/academy/patterns/hammer.png"]) expect(covers(path), path).toBe(false);
  });
});

describe("reports of blocked scripts", () => {
  const send = (body: unknown) =>
    reportRoute(new Request(`${SITE}/api/security/csp-report`, { method: "POST", headers: { "content-type": "application/csp-report", origin: SITE }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  const old = (page: string, blocked: string, rule = "script-src-elem") => ({ "csp-report": { "document-uri": page, "blocked-uri": blocked, "effective-directive": rule, "script-sample": "secret()", referrer: `${SITE}/private` } });

  it("keeps the rule, the blocked host and the page path, and nothing else", async () => {
    expect((await send(old(`${SITE}/journal?email=ann@example.com#x`, "https://evil.example/steal?token=abc"))).status).toBe(204);
    expect((await send({ "csp-report": { "document-uri": `${SITE}/pro?a=1`, "blocked-uri": "inline", "violated-directive": "script-src-attr 'none'" } })).status).toBe(204);
    const saved = await events();
    expect(saved.map((e) => e.detail)).toEqual([
      { rule: "script-src-elem", blocked: "evil.example", page: "/journal" },
      { rule: "script-src-attr", blocked: "inline", page: "/pro" },
    ]);
    expect(JSON.stringify(saved)).not.toMatch(/ann@|token|secret|private/);
  });

  it("drops other sites, browser extensions and nonsense", async () => {
    for (const report of [old("https://evil.example/x", "inline"), old(`${SITE}/`, "chrome-extension://abc/x.js"), old(`${SITE}/`, "inline", "<b>"), {}, [], { "csp-report": {} }, null, 7])
      expect((await send(report)).status).toBe(204);
    expect(await events()).toEqual([]);
    expect((await send("{oops")).status).toBe(400);
    expect(readReport(old(`${SITE}/${"a".repeat(500)}`, `https://${"b.".repeat(100)}example/`), SITE)).toMatchObject({ page: expect.stringMatching(/^.{200}$/), blocked: expect.stringMatching(/^.{100}$/) });
  });

  it("cannot be used to fill the database", async () => {
    const statuses = [];
    for (let i = 0; i < 32; i++) statuses.push((await send(old(`${SITE}/`, "inline"))).status);
    expect(statuses.filter((s) => s === 429)).toHaveLength(2);
    expect(await events()).toHaveLength(30);
    await getDb().delete(rateLimits);
    // As if 999 were saved today: the next one still is, the one after it is not.
    await hitRateLimit({ name: "security-script-blocked", max: 1000, windowSeconds: 86_400 }, "all");
    await getDb().update(rateLimits).set({ count: 999 });
    await send(old(`${SITE}/`, "inline"));
    expect(await events()).toHaveLength(31);
    await send(old(`${SITE}/`, "inline"));
    expect(await events()).toHaveLength(31);
  });
});
