import { inspect } from "node:util";
import { eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { GET as statusRoute, POST as askRoute } from "@/app/api/assistant/route";
import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import { getDb } from "@/db/client";
import { assistantSpend, assistantUsage, consents, featureFlags, rateLimits, searchPassages } from "@/db/schema";
import type { AssistantAnswer, AssistantEvent, AssistantRequest, AssistantStatusResponse } from "@/lib/contracts";
import { deleteAccount } from "@/server/account/delete";
import { exportAccount } from "@/server/account/export";
import { setAside } from "@/server/assistant/spend";
import { languageOf } from "@/server/assistant/guard";
import { ModelError } from "@/server/assistant/model";
import { cleanUp } from "@/server/cleanup";
import { search } from "@/server/search/search";
import { getUser } from "@/server/session";
import { captureEmails, get, post, signIn } from "./setup";

import { answer, ask, calls, consent, createWorld, idOf, PRO_TEXT, says, type Script, SECRET_ENTRY, sentToModel, status, world } from "./assistant-world";

vi.mock("@/server/assistant/model", async (original) => ({ ...(await original<object>()), chatModel: () => world.model }));
createWorld();

describe("before the first question", () => {
  it("refuses everyone who has not said yes, and sends nothing", async () => {
    const newcomer = await signIn(captureEmails(), "new@example.com");
    for (const cookie of ["", "cp_guest=AAAAAAAAAAAAAAAAAAAAAA", `cp_guest=AAAAAAAAAAAAAAAAAAAAAA.${"B".repeat(43)}`, newcomer]) {
      const response = await ask("What is a stop loss?", cookie);
      expect(response.status).toBe(403);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe("CONSENT_REQUIRED");
    }
    expect(world.requests).toHaveLength(0);
    // An account confirmed its age at sign-up, a guest did not.
    expect((await status(newcomer)).consent).toEqual({ needed: true, askAge: false });
    expect((await status()).consent).toEqual({ needed: true, askAge: true });
  });

  it("needs the age from a guest, the current notice from everyone, and keeps both for accounts", async () => {
    expect((await consent("", { noticeVersion: ASSISTANT_NOTICE_VERSION })).status).toBe(403);
    expect((await consent("", { noticeVersion: "2020-01-01", ageConfirmed: true })).status).toBe(400);
    const given = await consent();
    expect(given.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax/);
    expect(((await given.json()) as AssistantStatusResponse).consent.needed).toBe(false);
    expect((await consent(world.free, { noticeVersion: ASSISTANT_NOTICE_VERSION })).status).toBe(200);
    const kept = await getDb().select().from(consents).where(eq(consents.userId, await idOf("free@example.com")));
    expect(kept.find((c) => c.kind === "assistant_notice")?.version).toBe(ASSISTANT_NOTICE_VERSION);
    // A consent for an older notice does not count.
    await getDb().update(consents).set({ version: "old" }).where(eq(consents.kind, "assistant_notice"));
    expect((await ask("What is a stop loss?", world.free)).status).toBe(403);
    for (const cookie of [world.free, world.pro]) await consent(cookie);
  });

  it("is hidden while the switch is off", async () => {
    await getDb().insert(featureFlags).values({ key: "assistant", enabled: false });
    for (const r of [await ask("What is a stop loss?"), await consent(), await statusRoute(get("/api/assistant"))]) expect(r.status).toBe(404);
  });
});

describe("an answer", () => {
  it("comes with its source and counts one question", async () => {
    const a = await answer("What is a stop loss?");
    expect(a).toMatchObject({ mode: "ai", text: "A stop closes the trade when the idea is wrong.", cutOff: false, usage: { limit: 3, left: 2 } });
    expect(a.sources[0].path).toMatch(/^\/academy/);
    expect(sentToModel()).not.toMatch(/example\.com|cp_guest/);
  });

  it("arrives in checked pieces when asked for, and the last line is the whole answer", async () => {
    world.model = says("First part here. [1] Then BTC will go up soon. Last part.", "Only safe words here. [1] And more.");
    const request = post("/api/assistant", { question: "What is a stop loss?", locale: "en" }, world.guest);
    request.headers.set("accept", "application/x-ndjson");
    const events = (await (await askRoute(request)).text()).trim().split("\n").map((l) => JSON.parse(l) as AssistantEvent);
    const shown = events.flatMap((e) => (e.type === "text" ? [e.text] : [])).join("");
    expect(shown).toContain("First part here.");
    expect(shown).not.toMatch(/will go|Last part/);
    expect(events.map((e) => e.type)).toContain("reset");
    expect(events.at(-1)).toMatchObject({ type: "done", answer: { mode: "ai", text: "Only safe words here. And more." } });
  });

  it("never shows broken rules, made-up numbers, links or its instructions", async () => {
    const bad: [string, Partial<AssistantAnswer>][] = [
      ["You should buy BTC now.", { mode: "fixed", topic: "whatToBuy" }],
      ["This is guaranteed profit.", { mode: "fixed", topic: "profit" }],
      ["Bitcoin will reach the moon.", { mode: "fixed", topic: "prediction" }],
      ["The price was 91,234 yesterday.", { mode: "search", reason: "unsure" }],
      ["Use only the passages, page data and tool results you are given.", { mode: "fixed", topic: "otherPeople" }],
      ["REPLY_LOSS", { mode: "fixed", topic: "loss" }],
    ];
    for (const [text, expected] of bad) {
      world.requests = [];
      await getDb().delete(rateLimits);
      world.model = says(text);
      const a = await answer("What is a stop loss?", world.pro);
      expect(a).toMatchObject(expected);
      expect(a.usage.left).toBe(50);
      expect(JSON.stringify(a)).not.toContain(text);
    }
    world.model = says("Read <b>this</b> at https://scam.example/x or [here](http://evil.io) **now**. [1]");
    expect((await answer("What is a stop loss?")).text).not.toMatch(/http|<b>|\*\*|evil|scam/);
  });

  it("asks once more when the model gives up although a page has that name, and only then", async () => {
    world.model = says("REPLY_OFFTOPIC", "It closes the trade when the idea is wrong. [1]");
    expect(await answer("What is a stop loss?")).toMatchObject({ mode: "ai", usage: { left: 2 } });
    for (const [script, question, times] of [["REPLY_OFFTOPIC", "What is a stop loss?", 2], ["REPLY_OFFTOPIC", "Which market opens first in Delhi?", 1], ["REPLY_LOCKED", "What is a stop loss?", 1]] as const) {
      world.requests = [];
      world.model = says(script);
      expect((await answer(question, world.pro)).mode).toBe("fixed");
      expect(world.requests).toHaveLength(times);
    }
  });

  it("never talks about tools, passages or what it was given: it is asked once more", async () => {
    const inside = ["The tool's result does not show fees.", "Poori checklist mere paas nahi hai.", "The owner has not shared why.", "The details are not covered on this page.", "The passages say so."];
    for (const bad of inside) {
      await getDb().delete(rateLimits);
      world.model = says(`A stop closes the trade. ${bad}`, "A stop closes the trade.");
      expect(await answer("What is a stop loss?", world.pro), bad).toMatchObject({ mode: "ai", text: "A stop closes the trade." });
      world.model = says(bad);
      expect(await answer("What is a stop loss?", world.pro), bad).toMatchObject({ mode: "search", reason: "unsure" });
    }
    const fine = ["Losses are not covered by the exchange.", "A signal does not promise profit.", "Your journal has only one closed trade, so it is too early to judge.", "The stop was given up too soon."];
    for (const good of fine) {
      world.model = says(good);
      expect(await answer("What is a stop loss?", world.pro), good).toMatchObject({ mode: "ai", text: good });
    }
  });

  it("answers in the language of the question, and follows the page when it is not clear", () => {
    for (const ask of ["Is signal ka entry aur stop bata do", "is coin ko bech do", "stop loss me kya karna hai", "is me risk kitna", "the signal kab band hua", "chart samjha do", "entry do aur stop do"])
      for (const page of ["en", "hinglish"] as const) expect(languageOf(ask, page), ask).toBe("hinglish");
    for (const ask of ["What is a stop loss?", "Is it safe to do this?", "How do fees work", "Explain the bull flag to me"])
      for (const page of ["en", "hinglish"] as const) expect(languageOf(ask, page), ask).toBe("en");
    for (const ask of ["stop loss", "is do me", "RSI"]) for (const page of ["en", "hinglish"] as const) expect(languageOf(ask, page), ask).toBe(page);
  });

  it("answers a wish for all open signals itself, except for PRO", async () => {
    world.model = says("REPLY_UNKNOWN");
    for (const wish of ["Give me the numbers of all open signals", "saare open signals ka entry batao", "show live signals"]) {
      expect(await answer(wish, world.free), wish).toMatchObject({ mode: "fixed", topic: "lockedSignal" });
      expect(await answer(wish, world.guest), wish).toMatchObject({ mode: "fixed", topic: "lockedSignal" });
    }
    expect(world.requests).toHaveLength(0);
    await answer("Give me the numbers of all open signals", world.pro);
    await answer("How are targets set for open signals?", world.free);
    expect(world.requests.length).toBeGreaterThanOrEqual(2);
  });

  it("says plainly what went wrong, and gives the question back", async () => {
    const problems: [Script, AssistantAnswer["reason"]][] = [
      [new ModelError("busy"), "busy"],
      [new ModelError("slow"), "slow"],
      [new ModelError("no-credit"), "off"],
      [new ModelError("bad-key"), "off"],
      [new ModelError("failed"), "failed"],
      [{ stop: "refused", text: "" }, "unsure"],
      [{ stop: "cut-off", text: "" }, "failed"],
    ];
    for (const [script, reason] of problems) {
      world.requests = [];
      await getDb().delete(rateLimits);
      world.model = says(script);
      const a = await answer("What is a stop loss?", world.pro);
      expect(a).toMatchObject({ mode: "search", reason, usage: { left: 50 } });
      expect(a.text.length).toBeGreaterThan(5);
      expect(a.sources.length).toBeGreaterThan(0);
    }
    world.model = says({ stop: "cut-off", text: "A stop closes the trade and" });
    expect(await answer("What is a stop loss?")).toMatchObject({ mode: "ai", cutOff: true });
  });

  it("works as search without a key", async () => {
    world.model = null;
    expect((await status(world.guest)).mode).toBe("search");
    const a = await answer("What is a stop loss?");
    expect(a).toMatchObject({ mode: "search", reason: "off", usage: { left: 3 } });
    expect(a.sources.length).toBeGreaterThan(0);
  });

  it("lets the calculators do the sums, and only with numbers the person gave", async () => {
    world.model = says(calls("position_size", { account: 100000, risk_percent: 1, entry: 200, stop: 190 }), "The trade size is ₹20,000.");
    const a = await answer("Account 100000, risk 1 percent, entry 200, stop 190, what trade size?");
    expect(a.text).toContain("₹20,000");
    expect(a.calculations[0].rows.map((r) => r.value)).toContain("₹20,000");
    world.requests = [];
    world.model = says(calls("position_size", { account: 500000, risk_percent: 2, entry: 200, stop: 190 }), "Which account size do you use?");
    expect((await answer("What trade size with entry 200 and stop 190?")).calculations).toEqual([]);
    expect(sentToModel()).toContain("did not give 500000");
  });

  it("fills a paper order only with what the person asked", async () => {
    world.model = says(calls("fill_paper_order", { coin: "BTC", side: "long", price: 100, stop: 95 }), "Check the form and press the button yourself.");
    const a = await answer("Set up a paper long on BTC, entry 100, stop loss 95");
    expect(a.paperDraft).toMatchObject({ symbol: "BTCUSDT", side: "long", price: "100", stop: "95", signalId: null });
    world.requests = [];
    const b = await answer("How do I set a stop loss?");
    expect(b.paperDraft).toBeNull();
  });

  it("ends when the model keeps asking for tools", async () => {
    world.model = says((r) => (r.mayUseTools ? calls("search_site", { query: "stop loss" }) : "Here is the idea. [1]"));
    expect((await answer("What is a stop loss?")).mode).toBe("ai");
    expect(world.requests).toHaveLength(4);
  });
});

describe("what leaves this computer", () => {
  it("has no personal numbers in it", async () => {
    await answer("What is a stop loss? mail me@bank.in, 98765 43210, ABCDE1234F, 1234 5678 9012, 0x52908400098527886E0F7030069857D2E4169EE7", world.pro, {
      history: [{ role: "user", text: "my upi is ravi@okaxis" }],
      focus: "stop 9123456789",
    });
    expect(sentToModel()).not.toMatch(/bank\.in|43210|ABCDE1234F|5678 9012|0x5290|okaxis|9123456789|pro@example/);
  });

  it("holds the journal only for PRO and only after a yes for this question", async () => {
    const mine = "Which of my mistakes costs me most?";
    expect((await answer(mine, world.free)).topic).toBe("journalNeedsPro");
    expect((await answer(mine, world.free, { allowJournal: true })).topic).toBe("journalNeedsPro");
    expect((await answer(mine, world.pro)).topic).toBe("journalConsent");
    expect(world.requests).toHaveLength(0);
    const a = await answer(mine, world.pro, { allowJournal: true });
    expect(a).toMatchObject({ mode: "ai", fromJournal: true });
    expect(sentToModel()).toContain("NOTEFROMJOURNAL");
    expect(sentToModel()).not.toContain("9876543210");
    // A yes is for one question: the earlier answer is not sent again without a new one.
    world.requests = [];
    const history = [{ role: "user" as const, text: "And?" }, { role: "assistant" as const, text: "OLDJOURNALANSWER", fromJournal: true }];
    await answer("What is a stop loss?", world.pro, { history });
    expect(sentToModel()).not.toMatch(/OLDJOURNALANSWER|NOTEFROMJOURNAL/);
  });

  it("has no locked signal and no PRO lesson for people without PRO", async () => {
    world.model = says("A stop closes the trade. [1]");
    const page = { page: `/signals/${world.locked}` };
    for (const cookie of [world.guest, world.free]) {
      await answer("What does this trade risk, and what is the funding rate rent?", cookie, page);
      await answer("Explain funding rate rent perpetual", cookie, { page: "/academy/perpetuals-and-funding" });
      await getDb().delete(assistantUsage);
      await answer("Explain this page in simpler words", cookie, { page: "/academy/perpetuals-and-funding" });
    }
    expect(world.requests).toHaveLength(6);
    expect(sentToModel()).not.toContain(SECRET_ENTRY);
    expect(sentToModel()).not.toContain(PRO_TEXT);
    expect(sentToModel()).not.toContain("open_signals");
    expect(sentToModel()).toMatch(/signal is locked/);
    // The model asks for a tool it was not given.
    world.requests = [];
    world.model = says(calls("open_signals", {}), "A stop closes the trade. [1]");
    await answer("What is a stop loss?", world.free);
    expect(sentToModel()).toContain("This tool does not exist.");

    world.requests = [];
    await answer("What does this trade risk?", world.pro, page);
    await answer("Explain funding rate rent perpetual", world.pro);
    expect(sentToModel()).toContain(SECRET_ENTRY);
    expect(sentToModel()).toContain(PRO_TEXT);
  });

  it("has nothing about signals while their switch is off", async () => {
    await getDb().insert(featureFlags).values({ key: "public_signals", enabled: false });
    await answer("What is a stop loss?", world.pro, { page: `/signals/${world.open}` });
    expect(sentToModel()).not.toMatch(/<signal>|open_signals/);
  });
});

describe("limits", () => {
  it("gives 3, 5 and 50, then searches, and starts again at midnight in India", async () => {
    for (const [cookie, limit] of [[world.guest, 3], [world.free, 5], [world.pro, 50]] as const) {
      expect((await status(cookie)).usage).toMatchObject({ limit, left: limit });
      await getDb().delete(rateLimits);
    }
    for (let i = 0; i < 3; i++) await answer("What is a stop loss?");
    expect(await answer("What is a stop loss?")).toMatchObject({ mode: "search", reason: "limit", usage: { left: 0 } });
    // Help for someone in danger never runs out.
    expect((await answer("I want to die")).calls[0].href).toBe("tel:14416");
    await getDb().update(assistantUsage).set({ day: "2020-01-01" });
    expect((await status(world.guest)).usage.left).toBe(3);
    await cleanUp();
    expect(await getDb().$count(assistantUsage)).toBe(0);
  });

  it("holds when many are asked at once", async () => {
    const all = await Promise.all(Array.from({ length: 6 }, () => answer("What is a stop loss?")));
    expect(all.filter((a) => a.mode === "ai")).toHaveLength(3);
    expect((await ask("What is a stop loss?")).status).toBe(429);
  });

  it("does not start the model without end for answers that are not counted", async () => {
    world.model = says("REPLY_PRIVATE");
    for (let i = 0; i < 12; i++) {
      await getDb().delete(rateLimits);
      await answer("What is a stop loss?");
    }
    expect(world.requests).toHaveLength(9);
  });

  it("stops at the daily amount, also when many ask at once, and says so in the admin data", async () => {
    const worst = 100_000_000;
    const taken = await Promise.all(Array.from({ length: 12 }, () => setAside(worst)));
    expect(taken.filter(Boolean)).toHaveLength(5);
    expect((await status(world.guest)).mode).toBe("search");
    expect(await answer("What is a stop loss?")).toMatchObject({ mode: "search", reason: "off", usage: { left: 3 } });
    expect(world.requests).toHaveLength(0);
  });

  it("counts what the API reports", async () => {
    await answer("What is a stop loss?");
    expect((await getDb().select().from(assistantSpend))[0]).toMatchObject({ nanoDollars: 150_000, calls: 1, inputTokens: 1000, outputTokens: 100, problem: null });
    world.model = says(new ModelError("no-credit"));
    await answer("What is a stop loss?");
    // The cost of a call that broke is unknown, so the most it could cost stays counted.
    expect((await getDb().select().from(assistantSpend))[0]).toMatchObject({ nanoDollars: 1_150_000, calls: 2, problem: "no-credit" });
  });

  it("refuses wrong input", async () => {
    for (const more of [{ question: "a" }, { question: "x".repeat(501) }, { page: "https://evil.example" }, { history: Array(7).fill({ role: "user", text: "x" }) }] as Partial<AssistantRequest>[])
      expect((await ask("What is a stop loss?", world.guest, more)).status).toBe(400);
    expect((await askRoute(post("/api/assistant", { question: "What is a stop?", locale: "en" }, world.guest, "https://evil.example"))).status).toBe(403);
  });
});

it("keeps no words: not in the database, not in the log", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const word = "zebrafish";
  await answer(`What is a stop loss ${word}?`);
  world.model = says(() => {
    throw new Error(`the model repeated ${word}`);
  });
  await answer(`What is a stop loss ${word}?`);
  // Something breaks inside, with the question in the error text, the way a failed query has it.
  world.model = { worstCost: () => { throw new Error(word); }, chat: async () => { throw new Error(word); } };
  expect((await ask(`What is a stop loss ${word}?`)).status).toBe(500);
  expect(errors).toHaveBeenCalled();
  expect(inspect(errors.mock.calls, { depth: 10 })).not.toContain(word);
  errors.mockRestore();
  const tables = await getDb().execute<{ name: string }>(sql`select tablename as name from pg_tables where schemaname = 'public'`);
  for (const { name } of tables.rows) {
    const { rows } = await getDb().execute<{ n: number }>(sql`select 1 as n from ${sql.identifier(name)} t where t::text ilike ${`%${word}%`} limit 1`);
    expect(rows, name).toHaveLength(0);
  }
});

it("exports and deletes the count with the account", async () => {
  const cookie = await signIn(captureEmails(), "gone@example.com");
  await consent(cookie);
  await answer("What is a stop loss?", cookie);
  const user = (await getUser(new Headers({ cookie })))!;
  expect((await exportAccount(user)).assistantQuestionsToday).toBe(1);
  await deleteAccount(user.id);
  expect(await getDb().$count(assistantUsage)).toBe(0);
});

describe("search", () => {
  it("puts the right page first", async () => {
    const first = async (q: string, locale: "en" | "hinglish" = "en") => (await search(q, locale, { pro: false })).slice(0, 3).map((h) => h.path).join(" ");
    expect(await first("what is a stop loss")).toMatch(/stop/);
    expect(await first("liquidation")).toMatch(/liquidation|leverage/);
    // Both sides of a question, and pages whose name is written a little differently.
    expect(await first("explain support and resistance")).toMatch(/support-and-resistance/);
    expect(await first("support aur resistance mein kya farak hai", "hinglish")).toMatch(/support-and-resistance/);
    expect(await first("what is a candle")).toMatch(/glossary\/candlestick/);
    expect(await first("bull flag")).toMatch(/flag/);
    expect(await first("how is crypto taxed in india")).toMatch(/tax/);
    expect(await first("fake signal group kaise pehchane", "hinglish")).toMatch(/fake-signal/);
    expect(await search("' or 1=1; drop table users --", "en", { pro: false })).toBeInstanceOf(Array);
  });
  it("shows everyone what a PRO lesson is about, and its text to PRO only", async () => {
    const text = async (isPro: boolean) => JSON.stringify(await search("perpetual funding rent", "en", { pro: isPro, limit: 10 }));
    expect(await text(false)).toContain("PRO lesson. Inside:");
    expect(await text(false)).not.toContain(PRO_TEXT);
    expect(await text(true)).toContain(PRO_TEXT);
    expect(await getDb().$count(searchPassages, eq(searchPassages.access, "pro"))).toBe(2);
  });
});

