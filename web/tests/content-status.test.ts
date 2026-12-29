import { readFile } from "node:fs/promises";
import { expect, it, vi } from "vitest";
import { GET as securityTxt } from "@/app/.well-known/security.txt/route";
import { owner } from "@/config/owner";
import { seoOverview } from "@/lib/seo/overview";
import { createTestDatabase, get, SITE } from "./setup";

createTestDatabase();

it("the admin page counts every page once, says what is missing, and has nothing that approves a page", async () => {
  const { pages, counts } = seoOverview();
  expect(pages.length).toBeGreaterThan(300);
  expect(counts.en.draft + counts.en.reviewed + counts.en.open + counts.hinglish.draft + counts.hinglish.reviewed + counts.hinglish.open).toBe(pages.length);
  const page = await readFile("app/admin/content/page.tsx", "utf8");
  expect(page).not.toMatch(/<form|<button|<input|Submit/);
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
