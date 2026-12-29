import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ControlRoom } from "@/components/signals/tower/control-room";
import { SignalRide } from "@/components/signals/tower/ride";
import { getDb } from "@/db/client";
import { featureFlags, settings } from "@/db/schema";
import type { FullSignal, LockedSignal, Locale, Signal } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { signalsCopy } from "@/lib/ui/copy";
import { between, floorOf, inOrder, inShaft, lastFloor, matches, newsOf, routeOf, stopFloor } from "@/lib/ui/lift";
import { liftWords } from "@/lib/ui/lift-words";
import { sampleSignals } from "@/lib/ui/mock/signals";
import { setFlag } from "@/server/flags";
import { createSignal } from "@/server/signals/log";
import { LONG } from "./market";
import { createTestDatabase } from "./setup";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
createTestDatabase();

const samples = sampleSignals({}).signals;
const full = samples.filter((s): s is FullSignal => !s.locked);
const long = full.find((s) => s.direction === "long")!;
const short = full.find((s) => s.direction === "short")!;

/** Numbers and words that appear nowhere else. A locked signal carries them here on purpose, as if the server had made a mistake. */
const SECRET = { entry: "7311.913", stop: "7177.719", targets: ["7433.331", "7557.773", "7681.187"], currentStop: "7311.913", reason: "Secretreason", fillPrice: "7311.913", events: [{ kind: "entry", price: "7311.913", at: "2026-12-28T05:30:00.000Z", sequence: 9, hash: "secrethash" }] };
const locked = (change: Partial<LockedSignal> = {}) => ({ id: randomUUID(), example: true, symbol: "BTCUSDT", coin: "BTC", direction: "long", timeframe: "4h", pattern: null, status: "active", createdAt: "2026-12-28T04:30:00.000Z", ...change, ...SECRET, locked: true }) as unknown as LockedSignal;
const leaks = (html: string) => ["7311", "7177", "7433", "7557", "7681", "Secretreason", "secrethash", "7,311", "7,177", "7,433", "7,557", "7,681"].filter((x) => html.includes(x));

const html = (el: ReactElement) => renderToString(el);
const room = (signals: Signal[], locale: Locale = "en") =>
  html(createElement(ControlRoom, { copy: boardCopy(locale), lift: liftWords[locale], locale, first: { signals, next: { active: null, waiting: null, closed: null }, counts: { active: signals.length, waiting: 0, closed: 0 }, checkedAt: null } }));
const ride = (signal: Signal, locale: Locale = "en") =>
  html(createElement(SignalRide, { id: signal.id, first: { signal, checkedAt: null }, copy: { board: boardCopy(locale), lift: liftWords[locale] }, detail: signalsCopy[locale].detail, patterns: {}, locale }));

describe("floors", () => {
  it("puts every level on its own floor, for long and short", () => {
    for (const s of [long, short]) {
      expect([s.stop, s.entry, ...s.targets].map((p) => Math.round(floorOf(s, Number(p)) * 1e6) / 1e6 + 0)).toEqual([-1, 0, 1, 2, 3]);
      const middle = (Number(s.entry) + Number(s.targets[0])) / 2;
      expect(floorOf(s, middle)).toBeCloseTo(0.5);
    }
  });
  it("keeps the lift in its shaft and shows the price between the stop and the next target", () => {
    expect([inShaft(-9), inShaft(9), inShaft(1.5)]).toEqual([-1.15, 3.25, 1.5]);
    const s: FullSignal = { ...long, events: [], currentStop: long.stop };
    expect(between(s, Number(s.stop))).toBe(0);
    expect(between(s, Number(s.targets[0]))).toBe(1);
  });
  it("moves the stop up after TP1 and TP2", () => {
    expect([stopFloor([]), stopFloor([{ kind: "tp1" }]), stopFloor([{ kind: "tp1" }, { kind: "tp2" }])]).toEqual([-1, 0, 1]);
  });
  it("draws the way of a stopped trade down to the basement", () => {
    const s = full.find((x) => x.status === "stopped")!;
    expect(routeOf(s).map((f) => Math.round(f) + 0)).toEqual([0, -1]);
    expect(lastFloor(s)).toBeCloseTo(-1);
  });
  it("sorts running before waiting before finished, and filters", () => {
    const rank = inOrder(samples).map((s) => (["active", "tp1", "tp2"].includes(s.status) ? 0 : s.status === "waiting" ? 1 : 2));
    expect(rank).toEqual([...rank].sort());
    expect(samples.filter((s) => matches(s, { direction: "short" })).every((s) => s.direction === "short")).toBe(true);
  });
});

describe("honest without a price and without JavaScript", () => {
  it("draws an open lift as unknown, not at a price nobody knows", () => {
    const s: FullSignal = { ...long, status: "active", closedAt: null, resultAfterFees: null, events: [], filledAt: long.createdAt };
    const page = ride(s);
    expect(page).toContain("data-lost");
    expect(page).toMatch(/data-price="true" hidden=""/);
    expect(page).toContain(liftWords.en.noPrice);
  });
  it("shows the finished ones as they ended", () => {
    expect(ride(full.find((s) => s.status === "tp3")!)).not.toContain("data-lost");
  });
  // React hides a large streamed part until JavaScript runs, so the board may not stand in a Suspense.
  it("puts the board into the page itself", () => {
    expect(readFileSync("components/views/signals.tsx", "utf8")).not.toContain("<Suspense");
  });
});

describe("locked signals on the new pages", () => {
  it.each(["en", "hinglish"] as const)("show none of their numbers, even if the server sent them by mistake (%s)", (locale) => {
    for (const status of ["waiting", "active", "tp1", "tp2"] as const) {
      const s = locked({ status });
      expect(leaks(room([s], locale))).toEqual([]);
      expect(leaks(ride(s, locale))).toEqual([]);
    }
    expect(newsOf([locked()], 9)).toEqual([]);
  });
  it("look the same whatever their numbers are", () => {
    const a = locked();
    const b = { ...a, entry: "1", stop: "0.5", targets: ["2", "3", "4"], reason: "Other" } as unknown as LockedSignal;
    expect(room([a])).toBe(room([b]));
    expect(ride(a)).toBe(ride(b));
  });
  it("still show the numbers of signals that are open to everyone", () => {
    expect(ride(long)).toContain(long.reason);
    expect(room([long])).toContain(long.reason);
  });
});

describe("every state", () => {
  it.each(full.map((s) => [s.status, s] as const))("%s is complete in the page without JavaScript, with its label", (_, s) => {
    const page = ride(s);
    for (const text of [boardCopy("en").example, boardCopy("en").education, boardCopy("en").status[s.status]]) expect(page).toContain(text);
    expect(room([s])).toContain(`/signals/${s.id}`);
  });
  it("shows a building ready for the first signal when there is none", () => {
    expect(room([])).toContain(liftWords.en.empty.title);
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
    const { guestBoard, guestSignal } = await import("@/components/signals/tower/guest");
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
  it("is empty while signals are switched off, and nothing for a wrong address", async () => {
    const { guestBoard, guestSignal } = await import("@/components/signals/tower/guest");
    await setFlag("test", "public_signals", false);
    expect((await guestBoard())!.signals).toEqual([]);
    expect(await guestSignal(ids[0])).toBe("missing");
    expect(await guestSignal("not-an-id")).toBe("missing");
    expect(await guestSignal(randomUUID())).toBe("missing");
  });
});
