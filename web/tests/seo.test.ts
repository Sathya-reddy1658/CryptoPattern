import { spawnSync } from "node:child_process";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { changed, publicOrigin, readSitemap } from "../scripts/seo/indexnow.mjs";
import { dateProblem, robotsAllows } from "../scripts/seo/rules.mjs";

const CHECK = { NEXT_PUBLIC_SITE_URL: "https://seo-check.invalid", SEO_CHECK_DRAFTS: "1" };
/** The library reads its settings on every call, but remembers pages, so each test loads it again. */
async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const key of ["VERCEL", "VERCEL_ENV", "NEXT_PUBLIC_SITE_URL", "SEO_CHECK_DRAFTS"]) vi.stubEnv(key, env[key]);
  return { seo: await import("@/lib/seo"), robots: (await import("@/app/robots")).default, sitemap: (await import("@/app/sitemap")).default };
}
afterEach(() => vi.unstubAllEnvs());

describe("drafts and the public address", () => {
  it("keeps drafts out of search on a public site, and out of the sitemap", async () => {
    const { seo, sitemap } = await load({ NEXT_PUBLIC_SITE_URL: "https://real-site.com" });
    const draft = seo.allPages().find((p) => p.frontmatter.status === "draft")!;
    expect(seo.contentMetadata(draft).robots).toMatchObject({ index: false });
    expect(sitemap().some((e) => e.url.endsWith(draft.path))).toBe(false);
    expect(seo.sitePageMetadata("en", "terms").robots).toMatchObject({ index: false });
    expect(seo.sitePageMetadata("en", "signals").robots).toMatchObject({ index: true });
  });
  it("shows drafts as reviewed only in a check build", async () => {
    const { seo } = await load(CHECK);
    expect(seo.contentMetadata(seo.allPages()[0]).robots).toMatchObject({ index: true });
  });
  it.each([
    ["on Vercel", { ...CHECK, VERCEL: "1" }],
    ["with a real address", { ...CHECK, NEXT_PUBLIC_SITE_URL: "https://real-site.com" }],
    ["without an address", { SEO_CHECK_DRAFTS: "1" }],
  ])("refuses the drafts switch %s", async (_, env) => {
    const { seo } = await load(env as Record<string, string>);
    expect(() => seo.isIndexable({ ...seo.allPages()[0], frontmatter: { ...seo.allPages()[0].frontmatter, status: "draft" } })).toThrow(/only works in a local/);
  });
  it("closes a build without a public address, and never blocks personal pages by robots.txt", async () => {
    const local = await load({});
    expect(local.robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    const { robots } = await load({ NEXT_PUBLIC_SITE_URL: "https://real-site.com" });
    expect(JSON.stringify(robots())).not.toMatch(/account|sign-in|journal/);
  });
});

describe("tags", () => {
  it("gives personal pages noindex, and single signals no address", async () => {
    const { seo } = await load(CHECK);
    expect(seo.privateMetadata("hinglish", "account")).toMatchObject({ robots: { index: false }, alternates: { canonical: "https://seo-check.invalid/hinglish/account" } });
    expect(seo.privateMetadata("en", "signal").alternates).toBeUndefined();
  });
  it("points a PRO lesson at itself without letting search engines have it", async () => {
    const { seo } = await load(CHECK);
    expect(seo.lessonMetadata("en", "open-interest")).toMatchObject({ robots: { index: false }, alternates: { canonical: "https://seo-check.invalid/academy/open-interest" } });
    expect(seo.lessonMetadata("en", "no-such-lesson")).toEqual({});
  });
  it("puts no win rate on a share image", async () => {
    const { seo } = await load(CHECK);
    const pages = [...seo.sharePages().values()];
    expect(pages.filter((p) => (p.pattern && p.title.includes("%")) || /\d+(\.\d+)?%.*(win|worked|success|jeet|chala)|win.*\d%/i.test(p.title)).map((p) => p.title)).toEqual([]);
    expect(pages.find((p) => p.path === "/academy/patterns/three-black-crows")!.title).toBe("Three black crows");
  });
  it("invents nobody: no author, no mistake link and no contact page until the owner fills them in", async () => {
    const { seo } = await load(CHECK);
    const page = seo.getPage("en", "patterns", "hammer")!;
    const trust = seo.trustFor(page);
    expect(trust.author).toBeUndefined();
    expect(trust.mistake).toBeUndefined();
    expect(seo.articleData(page)).not.toHaveProperty("author");
    expect(trust.sources.items[0].href).toBe("/academy/guides/we-tested-45-patterns");
    expect(seo.contactPage("en")).toBeNull();
    expect(seo.sitePageReady("contact")).toBe(false);
  });
  it("fills in the author, mistake link and contact page once the details are real", async () => {
    vi.doMock("@/config/owner", () => ({ owner: { authorName: "Test Person", authorLinks: [], legalName: "Test Firm", address: "1 Test Road", contactEmail: "hi@test.test", complaintsName: "Test Person", complaintsEmail: "c@test.test", complaintsPhone: "000" } }));
    const { seo } = await load(CHECK);
    vi.doUnmock("@/config/owner");
    for (const locale of ["en", "hinglish"] as const) expect(JSON.stringify(seo.contactPage(locale))).not.toMatch(/[{]\w+[}]|undefined|PLACEHOLDER/);
    expect(seo.trustFor(seo.getPage("en", "patterns", "hammer")!)).toMatchObject({ author: { name: "Test Person" }, mistake: { href: expect.stringMatching(/^mailto:hi@test\.test/) } });
  });
});

describe("share images", () => {
  const get = async (path: string[]) => {
    const { GET, generateStaticParams } = await import("@/app/og/[...path]/route");
    return { made: generateStaticParams(), answer: await GET(new Request("http://localhost/og"), { params: Promise.resolve({ path }) }) };
  };
  beforeAll(async () => void (await load(CHECK)), 30_000);
  it("draws one small PNG for a page, the same for everyone", async () => {
    const { made, answer } = await get(["hinglish", "academy", "patterns", "hammer.png"]);
    expect(made).toContainEqual({ path: ["hinglish", "academy", "patterns", "hammer.png"] });
    expect(answer.headers.get("content-type")).toBe("image/png");
    expect(answer.headers.get("cache-control")).toMatch(/^public, /);
    expect(answer.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    const image = Buffer.from(await answer.arrayBuffer());
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(image.length).toBeLessThan(300 * 1024);
  });
  it("never writes text from the address on an image", async () => {
    for (const path of [["en", "academy", "win-10x-profit.png"], ["en", "academy", "hammer"], ["..", "content"]]) expect((await get(path)).answer.status).toBe(404);
  });
});

describe("the admin overview", () => {
  it("lists every page in both languages and approves nothing", async () => {
    await load({});
    const { seoOverview } = await import("@/lib/seo/overview");
    const { pages, counts } = seoOverview();
    expect(pages.filter((p) => p.type !== "site")).toHaveLength(332);
    expect(counts.en.draft).toBe(counts.hinglish.draft);
    expect(pages.find((p) => p.path === "/about")!.missing[0]).toMatch(/notes for the owner/);
  });
});

describe("IndexNow", () => {
  it.each([undefined, "", "http://site.com", "http://localhost:3000", "https://localhost", "https://192.168.1.4", "https://seo-check.invalid", "https://mysite"])("refuses %s", (address) => {
    expect(() => publicOrigin(address)).toThrow();
  });
  it("sends only new and changed pages", () => {
    const list = readSitemap("<url><loc>https://a.com/x</loc><lastmod>2026-12-01</lastmod></url><url><loc>https://a.com/y</loc></url><url><loc>https://a.com/z</loc><lastmod>2026-12-02</lastmod></url>");
    expect(changed(list, { "https://a.com/x": "2026-12-01", "https://a.com/z": "2026-12-01" }).map((e: { url: string }) => e.url)).toEqual(["https://a.com/y", "https://a.com/z"]);
  });
  it("stops with an error when there is no address", () => {
    const run = spawnSync(process.execPath, ["scripts/seo/indexnow.mjs", "--send"], { env: { PATH: process.env.PATH, NODE_ENV: "test" }, encoding: "utf8" });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/no public address/);
  });
});

describe("the check's own rules", () => {
  it("knows bad dates", () => {
    const now = Date.parse("2026-12-29T20:00:00Z"); // already the 30th in India
    expect(dateProblem("2026-12-30", now)).toBeNull();
    expect(dateProblem("2026-12-31", now)).toMatch(/future/);
    expect(dateProblem("2026-12-29T10:00", now)).toMatch(/not a valid/);
  });
  it("reads robots.txt: a robot's own group replaces the general one", () => {
    const txt = "User-agent: *\nAllow: /\nDisallow: /admin\n\nUser-agent: GPTBot\nDisallow: /";
    expect([robotsAllows(txt, "Googlebot", "/x"), robotsAllows(txt, "Googlebot", "/admin/x"), robotsAllows(txt, "GPTBot", "/x")]).toEqual([true, false, false]);
  });
  it("refuses to run on Vercel or against a shared database", () => {
    for (const env of [{ VERCEL: "1" }, { SEO_DATABASE_URL: "postgres://x@127.0.0.1/crypto_pattern_dev" }, { SEO_DATABASE_URL: "postgres://x@db.example.com/test" }]) {
      const run = spawnSync(process.execPath, ["scripts/seo/check.mjs", "--no-build"], { env: { PATH: process.env.PATH, NODE_ENV: "test", ...env } as unknown as NodeJS.ProcessEnv, encoding: "utf8" });
      expect(run.status).toBe(2);
    }
  });
});
