import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardRoom } from "@/components/signals/scene/board-room";
import { SignalStory } from "@/components/signals/scene/story";
import { getDb } from "@/db/client";
import { featureFlags, settings } from "@/db/schema";
import type { FullSignal, LockedSignal, Locale, Signal } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { signalsCopy } from "@/lib/ui/copy";
import { sampleSignals } from "@/lib/ui/mock/signals";
import { between, inOrder, matches, moveFrom, stopAfter, whatIf, whereNow } from "@/lib/ui/plan";
import { sceneWords } from "@/lib/ui/scene-words";
import { priceText } from "@/lib/ui/signals";
import { setFlag } from "@/server/flags";
import { createSignal } from "@/server/signals/log";
import { LONG } from "./market";
import { createTestDatabase } from "./setup";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
createTestDatabase();

const samples = sampleSignals({}).signals;
const full = samples.filter((s): s is FullSignal => !s.locked);
const long = full.find((s) => s.direction === "long")!;

/** Numbers and words that appear nowhere else. A locked signal carries them here on purpose, as if the server had made a mistake. */
const SECRET = { entry: "7311.913", stop: "7177.719", targets: ["7433.331", "7557.773", "7681.187"], currentStop: "7311.913", reason: "Secretreason", fillPrice: "7311.913", events: [{ kind: "entry", price: "7311.913", at: "2026-12-28T05:30:00.000Z", sequence: 9, hash: "secrethash" }] };
const locked = (change: Partial<LockedSignal> = {}) => ({ id: randomUUID(), example: true, symbol: "BTCUSDT", coin: "BTC", direction: "long", timeframe: "4h", pattern: null, status: "active", createdAt: "2026-12-28T04:30:00.000Z", ...change, ...SECRET, locked: true }) as unknown as LockedSignal;
const leaks = (html: string) => ["7311", "7177", "7433", "7557", "7681", "Secretreason", "secrethash", "7,311", "7,177", "7,433", "7,557", "7,681"].filter((x) => html.includes(x));

const html = (el: ReactElement) => renderToString(el);
const room = (signals: Signal[], locale: Locale = "en") =>
  html(createElement(BoardRoom, { copy: boardCopy(locale), scene: sceneWords[locale], locale, first: { signals, next: { active: null, waiting: null, closed: null }, counts: { active: signals.length, waiting: 0, closed: 0 }, checkedAt: null } }));
const story = (signal: Signal, locale: Locale = "en") =>
  html(createElement(SignalStory, { id: signal.id, first: { signal, checkedAt: null }, copy: { board: boardCopy(locale), scene: sceneWords[locale] }, detail: signalsCopy[locale].detail, patterns: {}, locale }));

const w = sceneWords.en;
/** Round numbers, so a reader can check the sums: long from 100, out at 90, targets 110, 120 and 130. */
const deal = (change: Partial<FullSignal> = {}): FullSignal => ({ ...long, status: "active", direction: "long", entry: "100", stop: "90", targets: ["110", "120", "130"], currentStop: "90", events: [], filledAt: long.createdAt, closedAt: null, resultAfterFees: null, ...change });
const fall = (change: Partial<FullSignal> = {}) => deal({ direction: "short", stop: "110", targets: ["90", "80", "70"], currentStop: "110", ...change });
const event = (kind: FullSignal["events"][number]["kind"]) => ({ ...long.events[0], kind });

describe("where it stands now, in one sentence", () => {
  it("names whichever is nearer, the stop or the next target", () => {
    expect(whereNow(deal(), 108, w)).toBe("This trade is running. It takes its first profit if the price rises another 1.9%.");
    expect(whereNow(deal(), 92, w)).toBe("This trade is running. It ends with a loss if the price falls another 2.2%.");
    expect(whereNow(fall(), 92, w)).toBe("This trade is running. It takes its first profit if the price falls another 2.2%.");
    expect(whereNow(fall(), 108, w)).toBe("This trade is running. It ends with a loss if the price rises another 1.9%.");
    const one = { status: "tp1", events: [event("tp1")], currentStop: "100" } as const;
    expect(whereNow(deal({ ...one, events: [...one.events] }), 118, w)).toBe("Half of this trade is done, with a profit. It takes more profit if the price rises another 1.7%.");
    // After the first profit the rest no longer ends with the first loss.
    expect(whereNow(deal({ ...one, events: [...one.events] }), 102, w)).toBe("Half of this trade is done, with a profit. The rest ends if the price falls another 2.0%.");
  });
  it("does not say another 1% when the price is already past a line", () => {
    expect([whereNow(deal(), 89, w), whereNow(fall(), 111, w)]).toEqual(Array(2).fill(`${w.where.running} ${w.where.atStop}`));
    expect([whereNow(deal(), 111, w), whereNow(fall(), 89, w)]).toEqual(Array(2).fill(`${w.where.running} ${w.where.atTarget}`));
  });
  it("says so when it waits, when there is no price, and when it is locked", () => {
    const waits = { status: "waiting", filledAt: null } as const;
    expect(whereNow(deal(waits), 102, w)).toBe("This trade has not started. It starts if the price falls 2.0%.");
    expect(whereNow(fall(waits), 98, w)).toBe("This trade has not started. It starts if the price rises 2.0%.");
    expect(whereNow(deal(), null, w)).toBe("This trade is running. No price right now.");
    expect(whereNow(locked(), 7311, w)).toBe("This trade is running. The numbers open for everyone when it ends.");
  });
  it("has a sentence for every ending in both languages", () => {
    for (const s of full) for (const l of ["en", "hinglish"] as const) expect(whereNow(s, null, sceneWords[l]).length).toBeGreaterThan(8);
  });
});

describe("dragging the price", () => {
  it("tells what the plan does, for long and short", () => {
    expect(whatIf(deal(), 105, 101, w)).toMatchObject({ side: "calm", text: w.if.calm });
    expect(whatIf(deal(), 110, 101, w).text).toBe(w.if.targets[0]);
    expect(whatIf(fall(), 79, 101, w).text).toBe(w.if.targets[1]);
    expect(whatIf(fall(), 110, 101, w)).toMatchObject({ side: "out", text: w.if.out });
  });
  it("never shows a bigger loss than the stop allows, or a bigger gain than the last target", () => {
    expect(moveFrom(deal(), whatIf(deal(), 70, 101, w).price)).toBeCloseTo(-0.1);
    expect(moveFrom(fall(), whatIf(fall(), 140, 101, w).price)).toBeCloseTo(-0.1);
    expect(moveFrom(deal(), whatIf(deal(), 200, 101, w).price)).toBeCloseTo(0.3);
  });
  it("does not count anything before the entry", () => {
    const s = deal({ status: "waiting", filledAt: null });
    expect(whatIf(s, 115, 103, w)).toMatchObject({ on: false, text: w.if.notIn });
    expect(whatIf(s, 98, 103, w)).toMatchObject({ on: true, text: w.if.in });
    expect(whatIf(s, 88, 103, w)).toMatchObject({ side: "out", price: 90 });
  });
  it("moves the stop after targets 1 and 2", () => {
    expect([stopAfter(deal(), []), stopAfter(deal(), [{ kind: "tp1" }]), stopAfter(deal(), [{ kind: "tp1" }, { kind: "tp2" }])]).toEqual(["90", "100", "110"]);
    expect(whatIf(deal({ status: "tp1", currentStop: "100", events: [event("tp1")] }), 99, 112, w)).toMatchObject({ side: "out", text: w.if.outLater, price: 100 });
  });
});

describe("the board", () => {
  it("shows the price between the stop and the next target", () => {
    expect([between(deal(), 90), between(deal(), 110), between(fall(), 100)]).toEqual([0, 1, 0.5]);
  });
  it("sorts running before waiting before finished, and filters", () => {
    const rank = inOrder(samples).map((s) => (["active", "tp1", "tp2"].includes(s.status) ? 0 : s.status === "waiting" ? 1 : 2));
    expect(rank).toEqual([...rank].sort());
    expect(samples.filter((s) => matches(s, { direction: "short" })).every((s) => s.direction === "short")).toBe(true);
  });
});

describe("honest without a price and without JavaScript", () => {
  it("shows an open signal as unknown, not at a price nobody knows", () => {
    const page = story(deal());
    expect(page).toContain("data-lost");
    expect(page).toMatch(/data-price="true" hidden=""/);
    expect(page).toContain(w.where.noPrice);
  });
  it("says where the stop is now after target 1, also when the entry was filled at a slightly other price", () => {
    const page = story(deal({ status: "tp1", currentStop: "100.02", events: [event("entry"), event("tp1")] }));
    expect(page.split(w.stopMoved)).toHaveLength(2);
    expect(page).toContain(w.firstStop);
    expect(page).not.toContain(`<b>${w.buys}`);
  });
  it("does not say a trade ended somewhere when it never began", () => {
    expect(story(deal({ status: "cancelled", filledAt: null, currentStop: null, closedAt: long.createdAt, events: [event("expired")] }))).not.toContain(w.endedAt);
  });
  it("shows the finished ones as they ended", () => {
    expect(story(full.find((s) => s.status === "tp3")!)).not.toContain("data-lost");
  });
  // React hides a large streamed part until JavaScript runs, so the board may not stand in a Suspense.
  it("puts the board into the page itself", () => {
    expect(readFileSync("components/views/signals.tsx", "utf8")).not.toContain("<Suspense");
  });
});

describe("the first screen for somebody new", () => {
  it("has the whole picture in the page, and the explaining sentences only on top of it", () => {
    for (const s of [deal(), fall()]) {
      const page = room([s]);
      for (const text of [w.sub, s.direction === "long" ? w.buys : w.sells, w.givesUp, ...w.profits, w.steps[s.direction], whereNow(s, null, w), w.arrows, w.fresh[1]]) expect(page).toContain(text);
      expect(page).not.toContain(s.direction === "long" ? w.sells : w.buys);
    }
  });
  it("leads to the newest finished trade, also when that one lost", () => {
    const lost = { ...full.find((s) => s.status === "stopped")!, id: randomUUID() };
    expect(room([deal(), lost, full.find((s) => s.status === "tp3")!])).toMatch(new RegExp(`/signals/${lost.id}" class="btn btn-solid|class="btn btn-solid[^>]*/signals/${lost.id}`));
    expect(room([deal()])).toContain("/how-to-use");
  });
});

describe("locked signals on the new pages", () => {
  it.each(["en", "hinglish"] as const)("show none of their numbers, even if the server sent them by mistake (%s)", (locale) => {
    for (const status of ["waiting", "active", "tp1", "tp2"] as const) {
      const s = locked({ status });
      expect(leaks(room([s], locale))).toEqual([]);
      expect(leaks(story(s, locale))).toEqual([]);
    }
  });
  it("look the same whatever their numbers are", () => {
    const a = locked();
    const b = { ...a, entry: "1", stop: "0.5", targets: ["2", "3", "4"], reason: "Other" } as unknown as LockedSignal;
    expect(room([a])).toBe(room([b]));
    expect(story(a)).toBe(story(b));
  });
  it("still show the numbers of signals that are open to everyone", () => {
    expect(story(long)).toContain(long.reason);
    expect(room([long])).toContain(priceText(long.entry));
  });
});

describe("every state", () => {
  it.each(full.map((s) => [s.status, s] as const))("%s is complete in the page without JavaScript, with its label", (_, s) => {
    const page = story(s);
    for (const text of [w.example, w.kind[s.direction], boardCopy("en").education, w.givesUp, s.direction === "long" ? w.buys : w.sells, ...w.profits, whereNow(s, null, w)]) expect(page).toContain(text.replaceAll("'", "&#x27;"));
    expect(room([s])).toContain(`/signals/${s.id}`);
  });
  it("shows a drawing marked as an example when there is no signal yet", () => {
    // One word of the headline stands in its own tag. What counts is that the words are there.
    const page = room([]).replace(/<\/?em>/g, "");
    for (const text of [w.empty.title, w.empty.note, boardCopy("en").example, w.givesUp, w.buys]) expect(page).toContain(text);
    // The drawing is not a signal, so nothing may lead to it.
    expect(page).not.toContain("/signals/drawing");
  });
});

describe("what the server puts in the page for everybody", () => {
  const ids: string[] = [];
  beforeAll(async () => {
    const at = Date.now() - 3_600_000;
    await getDb().update(settings).set({ value: 1 });
    for (let i = 0; i < 3; i++) {
      const id = randomUUID();
      ids.push(id);
      await createSignal("test", id, { ...LONG, entry: i ? "101.717" : "100", reason: i ? "Secretreason" : "Open reason", expiresAt: new Date(at + 86_400_000).toISOString() }, new Date(at + i * 1000));
    }
  });
  beforeEach(async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");
    await getDb().delete(featureFlags);
  });

  it("is only what a guest may see", async () => {
    const { guestBoard, guestSignal } = await import("@/components/signals/scene/guest");
    const board = (await guestBoard())!;
    expect(board.signals.map((s) => s.locked).sort()).toEqual([false, true, true]);
    const one = await guestSignal(ids[2]);
    for (const answer of [JSON.stringify(board), JSON.stringify(one)]) {
      expect(answer).not.toContain("101.717");
      expect(answer).not.toContain("Secretreason");
    }
    expect(JSON.stringify(await guestSignal(ids[0]))).toContain("Open reason");
    for (const s of board.signals.filter((x) => x.locked)) expect(Object.keys(s).sort()).toEqual(["coin", "createdAt", "direction", "example", "id", "locked", "pattern", "status", "symbol", "timeframe"]);
  });
  it("leaves the example signals to the browser, whatever their address looks like", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    const { guestSignal } = await import("@/components/signals/scene/guest");
    expect(await guestSignal(samples[0].id)).toBeNull();
  });
  it("is empty while signals are switched off, and nothing for a wrong address", async () => {
    const { guestBoard, guestSignal } = await import("@/components/signals/scene/guest");
    await setFlag("test", "public_signals", false);
    expect((await guestBoard())!.signals).toEqual([]);
    expect(await guestSignal(ids[0])).toBe("missing");
    expect(await guestSignal("not-an-id")).toBe("missing");
    expect(await guestSignal(randomUUID())).toBe("missing");
  });
});
