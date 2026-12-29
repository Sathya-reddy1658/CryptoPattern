import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as exportRoute } from "@/app/api/admin/waitlist/export/route";
import { GET as removePage, POST as remove } from "@/app/api/waitlist/remove/route";
import { POST as joinRoute } from "@/app/api/waitlist/route";
import { getDb } from "@/db/client";
import { waitlist } from "@/db/schema";
import { captureEmails, createTestDatabase, get, post, postForm, signInAdmin, SITE } from "./setup";

createTestDatabase();
let emails: string[];
let admin: string;
beforeAll(async () => {
  emails = captureEmails();
  admin = (await signInAdmin(emails)).cookie;
  emails.length = 0;
});
const join = (body: object = {}) => joinRoute(post("/", { email: "Fan@example.com", list: "pro", locale: "en", consent: true, ...body }));
const count = () => getDb().$count(waitlist);

describe("waiting list", () => {
  it("needs consent and a real email", async () => {
    for (const bad of [{ consent: false }, { consent: undefined }, { email: "x" }, { list: "vip" }, { locale: "fr" }])
      expect((await join(bad)).status).toBe(400);
    expect(await count()).toBe(0);
  });

  it("gives the same answer twice, saves once and sends one email", async () => {
    const first = await join();
    const second = await join({ email: "fan@example.com " });
    expect([first.status, await first.json()]).toEqual([second.status, await second.json()]);
    await vi.waitFor(() => expect(emails).toHaveLength(1));
    expect(await count()).toBe(1);
    await join({ list: "app" });
    expect(await count()).toBe(2);
  });

  it("removes with the emailed link, but not when a scanner only opens it", async () => {
    const link = new URL(/http\S+/.exec(emails[0])![0]);
    expect(link.origin).toBe(SITE);
    const page = await (await removePage(get(link.pathname + link.search))).text();
    const action = /action="([^"]+)"/.exec(page)![1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)));
    expect(await count()).toBe(2);
    const broken = `${link.pathname}?id=${link.searchParams.get("id")}&token=wrong`;
    expect((await remove(postForm(broken, {}))).status).toBe(400);
    expect((await remove(postForm(action, {}, "", "https://evil.test"))).status).toBe(403);
    expect(await count()).toBe(2);
    expect((await remove(postForm(action, {}))).status).toBe(200);
    expect((await getDb().select().from(waitlist)).map((w) => w.list)).toEqual(["app"]);
    expect((await remove(postForm(action, {}))).status).toBe(200);
  });

  it("works from an email app's own unsubscribe button, which sends no origin", async () => {
    await vi.waitFor(() => expect(emails).toHaveLength(2));
    const link = /http\S+/.exec(emails[1])![0];
    const oneClick = new Request(link, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
    expect((await remove(oneClick)).status).toBe(200);
    expect(await count()).toBe(0);
  });

  it("limits tries per email", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await join({ email: "busy@example.com" })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it("exports for the owner, with formulas made harmless", async () => {
    await join({ email: "+cmd@example.com" });
    expect((await exportRoute(postForm("/", {}))).status).toBe(401);
    const response = await exportRoute(postForm("/", {}, admin));
    expect(response.headers.get("content-disposition")).toContain("waiting-list.csv");
    const lines = (await response.text()).split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('"busy@example.com","pro","en"');
    expect(lines[1]).toContain("/api/waitlist/remove?id=");
    expect(lines[2]).toMatch(/^"'\+cmd@example.com"/);
  });
});
