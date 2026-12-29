import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect } from "vitest";
import { POST as consentRoute } from "@/app/api/assistant/consent/route";
import { GET as statusRoute, POST as askRoute } from "@/app/api/assistant/route";
import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import { getDb } from "@/db/client";
import { assistantSpend, assistantUsage, featureFlags, journalTrades, proLessons, rateLimits, users } from "@/db/schema";
import type { AssistantAnswer, AssistantRequest, AssistantStatusResponse } from "@/lib/contracts";
import type { ChatModel, ChatRequest, Reply } from "@/server/assistant/model";
import { grantPro } from "@/server/billing/entitlements";
import { indexProLessons } from "@/server/search/build";
import { createSignal } from "@/server/signals/log";
import { LONG } from "./market";
import { captureEmails, cookiesOf, createTestDatabase, get, post, signIn } from "./setup";

/** People, signals, a PRO lesson and a pretend model, for the two files that test the assistant. */
export const world = { model: null as ChatModel | null, requests: [] as ChatRequest[], guest: "", free: "", pro: "", locked: "", open: "" };

export type Script = string | Partial<Reply> | Error | ((r: ChatRequest) => string | Partial<Reply>);
/** Says these things in turn, then repeats the last one. */
export const says = (...script: Script[]): ChatModel => ({
  worstCost: () => 1_000_000,
  async chat(request) {
    world.requests.push(request);
    let next = script[Math.min(world.requests.length, script.length) - 1];
    if (typeof next === "function") next = next(request);
    if (next instanceof Error) throw next;
    const reply = typeof next === "string" ? { text: next } : next;
    for (const piece of (reply.text ?? "").match(/[\s\S]{1,7}/g) ?? []) request.onText(piece);
    return {
      content: [{ type: "text", text: reply.text ?? "" }],
      text: "",
      toolCalls: [],
      stop: "done",
      usage: { inputTokens: 1000, outputTokens: 100, nanoDollars: 150_000 },
      ...reply,
    };
  },
});
export const calls = (name: string, input: unknown): Partial<Reply> => ({
  stop: "tools",
  toolCalls: [{ id: "t1", name, input }],
  content: [{ type: "tool_use", id: "t1", name, input: input as Record<string, unknown> }],
});
export const sentToModel = () => JSON.stringify(world.requests.map((r) => [r.system, r.messages, r.tools]));

export const PRO_TEXT = "SECRETPROLESSON";
export const SECRET_ENTRY = "104.777";
export const idOf = async (email: string) => (await getDb().select().from(users).where(eq(users.email, email)))[0].id;
export const consent = (cookie = "", body: object = { noticeVersion: ASSISTANT_NOTICE_VERSION, ageConfirmed: true }) => consentRoute(post("/api/assistant/consent", body, cookie));

/** Call once at the top of a test file, which also has to mock chatModel (see there). */
export function createWorld() {
  createTestDatabase();
  beforeAll(async () => {
    const emails = captureEmails();
    world.free = await signIn(emails, "free@example.com");
    world.pro = await signIn(emails, "pro@example.com");
    await grantPro("test", "pro@example.com", null);
    world.guest = cookiesOf(await consent());
    for (const cookie of [world.free, world.pro]) await consent(cookie);
    // The two oldest open signals are free, so the third is locked.
    const at = new Date(Date.now() - 3_600_000);
    const expiresAt = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const ids = [randomUUID(), randomUUID(), randomUUID()];
    for (const id of ids) await createSignal("test", id, { ...LONG, reason: "Price closed above its last high. The stop sits under the last low, because below it the idea is wrong.", expiresAt, ...(id === ids[2] && { entry: SECRET_ENTRY }) }, at);
    [world.open, , world.locked] = ids;
    const [en, hinglish] = (["en", "hinglish"] as const).map((locale) => ({
      slug: "perpetuals-and-funding",
      locale,
      title: "Perpetuals",
      body: `## Rent\n\n${PRO_TEXT} funding rate perpetual rent sum explained.`,
      updatedAt: new Date(),
    }));
    await getDb().transaction(async (tx) => {
      await tx.insert(proLessons).values([en, hinglish]);
      await indexProLessons(tx);
    });
    await getDb().insert(journalTrades).values({
      userId: await idOf("pro@example.com"),
      id: randomUUID(),
      ...{ market: "BTC", direction: "long", entry: "100", exit: "90", stop: "95", amount: 5000, fees: 10, setup: "flag", mistakes: ["moved-stop" as never] },
      openedAt: new Date(Date.now() - 86_400_000),
      closedAt: new Date(),
      note: "NOTEFROMJOURNAL call me 9876543210",
      paper: false,
    });
  });
  beforeEach(async () => {
    world.requests = [];
    world.model = says("A stop closes the trade when the idea is wrong. [1]");
    for (const table of [rateLimits, assistantUsage, assistantSpend, featureFlags]) await getDb().delete(table);
  });
}

export const ask = (question: string, cookie = world.guest, more: Partial<AssistantRequest> = {}) => askRoute(post("/api/assistant", { question, locale: "en", ...more }, cookie));
export const answer = async (...args: Parameters<typeof ask>) => {
  const response = await ask(...args);
  expect(response.status).toBe(200);
  return (await response.json()) as AssistantAnswer;
};
export const status = async (cookie = "") => (await (await statusRoute(get("/api/assistant", cookie))).json()) as AssistantStatusResponse;

