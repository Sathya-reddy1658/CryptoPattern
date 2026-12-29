import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { GET as securityTxt } from "@/app/.well-known/security.txt/route";
import { owner } from "@/config/owner";
import { dueAgain, lastSeoCheck, listContent, sixMonthsBefore } from "@/server/admin/content-status";
import { createTestDatabase, get, SITE } from "./setup";

createTestDatabase();

it("says who reviewed a page and when, what is missing, and what is due again", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "cp-content-"));
  const page = async (locale: string, type: string, slug: string, lines: object, body = "Text") => {
    await mkdir(path.join(root, locale, type), { recursive: true });
    await writeFile(path.join(root, locale, type, `${slug}.mdx`), `---\n${Object.entries({ title: "T", description: "D", updated: "2026-01-05", ...lines }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n${body}`);
  };
  for (const locale of ["en", "hinglish"]) await page(locale, "guides", "good", { status: "reviewed", reviewedBy: "Asha", reviewed: "2026-07-01" });
  await page("en", "guides", "old", { status: "reviewed", reviewedBy: "Asha", reviewed: "2026-06-28" });
  await page("en", "guides", "nobody", { status: "reviewed" });
  await page("en", "pages", "about", { status: "draft", description: "" }, "By [OWNER: name] at [OWNER: address]");

  const pages = await listContent(root);
  const of = (slug: string) => pages.find((p) => p.slug === slug)!;
  expect(of("good")).toMatchObject({ reviewedBy: "Asha", reviewed: "2026-07-01", missing: [] });
  expect(of("nobody").missing).toEqual(["who reviewed it", "when it was reviewed", "the other language"]);
  expect(of("about")).toMatchObject({ type: "pages", status: "draft", missing: ["description", "2 places only the owner can fill in", "the other language"] });
  // Without a review date the day of the last fact check counts. Drafts are not "due again".
  expect(dueAgain(pages, new Date("2026-12-29T00:00:00Z")).map((p) => p.slug).sort()).toEqual(["nobody", "old"]);
});

it("counts six months back, also at the end of a month", () => {
  expect(["2026-12-29", "2026-08-31", "2027-03-15"].map((d) => sixMonthsBefore(new Date(d)))).toEqual(["2026-06-29", "2026-02-28", "2026-09-15"]);
});

it("reads the real pages, and the last check when there is one", async () => {
  expect((await listContent()).length).toBeGreaterThan(300);
  const file = path.join(await mkdtemp(path.join(tmpdir(), "cp-check-")), "r.json");
  expect(await lastSeoCheck(file)).toBeNull();
  await writeFile(file, "{broken");
  expect(await lastSeoCheck(file)).toBeNull();
  const result = { at: "2026-12-29T10:00:00.000Z", pages: 400, draftsAsReviewed: true, problems: { title: 2 }, warnings: {}, byPage: { "/faq": ["title: too long"] } };
  await writeFile(file, JSON.stringify(result));
  expect(await lastSeoCheck(file)).toEqual(result);
});

it("serves security.txt only with a real contact", async () => {
  const ask = () => securityTxt(get("/.well-known/security.txt"));
  if (owner.contactEmail.startsWith("PLACEHOLDER")) expect((await ask()).status).toBe(404);
  vi.spyOn(owner, "contactEmail", "get").mockReturnValue("security@site.example");
  const response = await ask();
  expect([response.status, response.headers.get("content-type")]).toEqual([200, "text/plain; charset=utf-8"]);
  const text = await response.text();
  expect(text).toContain("Contact: mailto:security@site.example\n");
  expect(text).toContain(`Canonical: ${SITE}/.well-known/security.txt\n`);
  const days = (Date.parse(/Expires: (\S+)/.exec(text)![1]) - Date.now()) / 86_400_000;
  expect(days).toBeGreaterThan(30);
  expect(days).toBeLessThan(365);
});
