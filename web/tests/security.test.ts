import { beforeEach, describe, expect, it } from "vitest";
import { POST as reportRoute } from "@/app/api/security/csp-report/route";
import { getDb } from "@/db/client";
import { rateLimits, securityEvents } from "@/db/schema";
import { readReport } from "@/server/security/csp-report";
import { adminCsp, BASE_HEADERS, OWN_SITE_ONLY, SITE_CSP } from "@/server/security-headers";
import { createTestDatabase, SITE } from "./setup";

createTestDatabase();
beforeEach(async () => {
  for (const table of [rateLimits, securityEvents]) await getDb().delete(table);
});
const events = () => getDb().select().from(securityEvents);

describe("browser rules", () => {
  const rules = (policy: string) => Object.fromEntries(policy.split("; ").map((r) => [r.split(" ")[0], r.split(" ").slice(1).join(" ")]));

  it("holds on public and admin pages", () => {
    for (const policy of [SITE_CSP, adminCsp("abc")])
      expect(rules(policy)).toMatchObject({
        "default-src": "'self'",
        "object-src": "'none'",
        "base-uri": "'none'",
        "script-src-attr": "'none'",
        "manifest-src": "'self'",
        "media-src": "'self'",
        "form-action": "'self'",
        "frame-ancestors": "'none'",
        "report-uri": "/api/security/csp-report",
        "report-to": "csp",
      });
    expect(rules(SITE_CSP)["script-src"]).toBe("'self' 'unsafe-inline'");
    expect(rules(adminCsp("abc"))["script-src"]).toBe("'self' 'nonce-abc' 'strict-dynamic'");
    const sent = Object.fromEntries(BASE_HEADERS.map((h) => [h.key, h.value]));
    expect(sent["Strict-Transport-Security"]).not.toContain("preload");
    expect(sent["Reporting-Endpoints"]).toBe('csp="/api/security/csp-report"');
  });

  it("lets other sites show the share pictures only", () => {
    const covers = (path: string) => new RegExp(`^${OWN_SITE_ONLY.source}$`).test(path);
    for (const path of ["/", "/academy/what-is-crypto", "/api/plan", "/admin", "/ogre"]) expect(covers(path), path).toBe(true);
    for (const path of ["/opengraph-image", "/academy/x/opengraph-image-1abc", "/hinglish/twitter-image.png", "/og/home.png"]) expect(covers(path), path).toBe(false);
  });
});

describe("reports of blocked scripts", () => {
  const send = (body: unknown, type = "application/csp-report") =>
    reportRoute(new Request(`${SITE}/api/security/csp-report`, { method: "POST", headers: { "content-type": type, origin: SITE }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  const old = (page: string, blocked: string, rule = "script-src-elem") => ({ "csp-report": { "document-uri": page, "blocked-uri": blocked, "effective-directive": rule, "script-sample": "secret()", referrer: `${SITE}/private` } });

  it("keeps the rule, the blocked host and the page path, and nothing else", async () => {
    expect((await send(old(`${SITE}/journal?email=ann@example.com#x`, "https://evil.example/steal?token=abc"))).status).toBe(204);
    const modern = [{ type: "csp-violation", url: `${SITE}/pro`, body: { documentURL: `${SITE}/pro?a=1`, effectiveDirective: "script-src-attr", blockedURL: "inline", sample: "secret()" } }, { type: "deprecation", body: {} }];
    expect((await send(modern, "application/reports+json")).status).toBe(204);
    const saved = await events();
    expect(saved.map((e) => e.detail)).toEqual([
      { rule: "script-src-elem", blocked: "evil.example", page: "/journal" },
      { rule: "script-src-attr", blocked: "inline", page: "/pro" },
    ]);
    expect(JSON.stringify(saved)).not.toMatch(/ann@|token|secret|private/);
    expect(saved[0].address).toMatch(/^[\w-]{22}$/);
  });

  it("drops other sites, browser extensions and nonsense", async () => {
    for (const report of [old("https://evil.example/x", "inline"), old(`${SITE}/`, "chrome-extension://abc/x.js"), old(`${SITE}/`, "inline", "<b>"), {}, [], [{ type: "csp-violation" }], null, 7])
      expect((await send(report)).status).toBe(204);
    expect(await events()).toEqual([]);
    expect((await send("{oops")).status).toBe(400);
    expect(readReport(old(`${SITE}/${"a".repeat(500)}`, `https://${"b.".repeat(100)}example/`), SITE)[0]).toMatchObject({ page: expect.stringMatching(/^.{200}$/), blocked: expect.stringMatching(/^.{100}$/) });
  });

  it("cannot be used to fill the database", async () => {
    const report = Array.from({ length: 20 }, (_, i) => ({ type: "csp-violation", body: { documentURL: `${SITE}/p${i}`, effectiveDirective: "script-src", blockedURL: "inline" } }));
    const statuses = [];
    for (let i = 0; i < 32; i++) statuses.push((await send(report, "application/reports+json")).status);
    expect(statuses.filter((s) => s === 429)).toHaveLength(2);
    expect(await events()).toHaveLength(150);
  });
});
