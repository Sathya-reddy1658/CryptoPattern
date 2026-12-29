import { describe, expect, it, vi } from "vitest";
import type { Candle } from "@/lib/contracts";
import { plain, tradeResult } from "@/server/signals/decimal";
import { advance, eventsInCandle, type CandleSource } from "@/server/signals/engine";
import { applyEvent, startState, type SignalState } from "@/server/signals/state";
import { exchangeSource } from "@/server/signals/tracker";
import { FakeMarket, inMinutes, LONG, SHORT } from "./market";

const T0 = Date.parse("2026-01-05T10:20:30Z");
const MINUTE = 60_000;
const STEP = { "1h": 60 * MINUTE, "1m": MINUTE, "1s": 1000 } as Record<string, number>;

type Path = [minute: number, price: number][];
/** Follows a signal along a made-up price path. `end` is in minutes. */
async function follow(base: typeof LONG | typeof SHORT, path: Path, { end = 600, wait = 300, change = (s: CandleSource) => s } = {}) {
  const market = new FakeMarket();
  market.prices.BTCUSDT = [[0, Number(base.marketPrice)], ...path.map(([m, p]): [number, number] => [T0 + m * MINUTE, p])];
  const all = (interval: string, from: number, to: number) => {
    const list: Candle[] = [];
    for (let t = Math.ceil(from / STEP[interval]) * STEP[interval]; t < to; t += STEP[interval]) list.push(market.candle("BTCUSDT", t, STEP[interval]));
    return list;
  };
  const source: CandleSource = {
    range: async (interval, from, to) => all(interval, from, to),
    next: async (interval, from) => all(interval, from, from + STEP[interval] * 2)[0],
  };
  const plan = { ...base, expiresAt: inMinutes(Math.floor(T0 / MINUTE) * MINUTE, wait), salt: "" };
  const run = await advance(startState(plan), Number(base.marketPrice), T0, T0 + end * MINUTE, change(source));
  return { ...run, story: run.events.map((e) => `${e.kind}${e.price ? ` ${e.price}` : ""}`), status: run.state.status, result: run.state.result };
}

describe("every way a signal can go", () => {
  it.each<[string, Path, string[], string, string | null]>([
    ["stays waiting", [[5, 101]], [], "waiting", null],
    ["is entered", [[5, 99]], ["entry 100"], "active", null],
    ["reaches TP1", [[5, 99], [9, 111]], ["entry 100", "tp1 110"], "tp1", null],
    ["reaches TP2", [[5, 99], [9, 111], [70, 121]], ["entry 100", "tp1 110", "tp2 120"], "tp2", null],
    ["reaches TP3", [[5, 99], [9, 111], [70, 121], [140, 131]], ["entry 100", "tp1 110", "tp2 120", "tp3 130"], "tp3", "0.173000"],
    ["reaches all targets in one jump", [[5, 99], [9, 140]], ["entry 100", "tp1 110", "tp2 120", "tp3 130"], "tp3", "0.173000"],
    ["is stopped at the stop", [[5, 99], [9, 90]], ["entry 100", "stopped 90"], "stopped", "-0.102000"],
    ["is stopped below the stop after a jump", [[5, 99], [9, 85]], ["entry 100", "stopped 85"], "stopped", "-0.152000"],
    ["falls back to entry after TP1", [[5, 99], [9, 111], [30, 100]], ["entry 100", "tp1 110", "breakeven 100"], "breakeven", "0.048000"],
    ["falls back to TP1 after TP2", [[5, 99], [9, 121], [30, 110]], ["entry 100", "tp1 110", "tp2 120", "trailing_stop 110"], "closed", "0.123000"],
  ])("a long that %s", async (_name, path, story, status, result) => {
    const run = await follow(LONG, path, { wait: 700 });
    expect({ story: run.story, status: run.status, result: run.result }).toEqual({ story, status, result });
    // The short is the exact mirror image around 100, so it must tell the same story.
    const flip = (p: number) => 200 - p;
    const mirrored = await follow(SHORT, path.map(([m, p]) => [m, flip(p)]), { wait: 700 });
    expect(mirrored.story).toEqual(story.map((s) => s.replace(/\d+$/, (p) => String(flip(Number(p))))));
    expect(mirrored.result).toBe(result);
  });

  it("expires at its deadline, and the market cannot enter it afterwards", async () => {
    const { story, status, events, result } = await follow(LONG, [[301, 99]]);
    expect({ story, status, result }).toEqual({ story: ["expired"], status: "cancelled", result: null });
    expect(events[0].at).toBe("2026-01-05T15:20:00.000Z");
    expect((await follow(LONG, [[299, 99]])).story).toEqual(["entry 100"]);
  });

  it("does not expire once it has been entered", async () => {
    expect((await follow(LONG, [[10, 99], [500, 111]])).story).toEqual(["entry 100", "tp1 110"]);
  });

  it("fills a breakout order at the price after the jump, not at a better one", async () => {
    const breakout = { ...LONG, marketPrice: "95" };
    expect((await follow(breakout, [[5, 100]])).story).toEqual(["entry 100"]);
    const jumped = await follow(breakout, [[5, 104], [20, 111], [30, 104]]);
    expect(jumped.story).toEqual(["entry 104", "tp1 110", "breakeven 104"]);
    expect(jumped.result).toBe("0.026846");
  });

  it("uses the first market price when the live price was missing at posting", async () => {
    const market = new FakeMarket();
    market.prices.BTCUSDT = [[0, 95], [T0 + 5 * MINUTE, 104]];
    const source: CandleSource = {
      range: async (interval, from, to) => {
        const list: Candle[] = [];
        for (let t = from; t < to; t += STEP[interval]) list.push(market.candle("BTCUSDT", t, STEP[interval]));
        return list;
      },
      next: async (interval, from) => market.candle("BTCUSDT", from, STEP[interval]),
    };
    const plan = { ...LONG, marketPrice: null, expiresAt: inMinutes(Math.floor(T0 / MINUTE) * MINUTE, 300), salt: "" };
    const run = await advance(startState(plan), null, T0, T0 + 60 * MINUTE, source);
    expect(run).toMatchObject({ reference: 95, events: [{ kind: "entry", price: "104" }] });
  });
});

describe("one candle touches both a target and the stop", () => {
  it("uses smaller candles to find the true order", async () => {
    // Both within the same hour and even the same minute, but in different seconds.
    const targetFirst = await follow(LONG, [[5, 99], [9, 111], [9.2, 89]]);
    expect(targetFirst.story).toEqual(["entry 100", "tp1 110", "breakeven 89"]);
    const stopFirst = await follow(LONG, [[5, 99], [9, 89], [9.2, 131]]);
    expect(stopFirst.story).toEqual(["entry 100", "stopped 89"]);
    expect([...targetFirst.events, ...stopFirst.events].some((e) => e.unclear)).toBe(false);
  });

  it("counts the stop, and says so, when even one second holds both", async () => {
    const half = 0.5 / 60;
    const { story, events } = await follow(LONG, [[5, 99], [9 + half / 2, 111], [9 + half, 89], [9 + half * 1.5, 100]]);
    expect(story).toEqual(["entry 100", "stopped 90"]);
    expect(events[1]).toMatchObject({ unclear: true, seenOn: "1s" });
  });

  it("does not count a target in the second of the entry, but does count the stop", async () => {
    const half = 0.5 / 60;
    expect((await follow(LONG, [[5 + half / 2, 111], [5 + half, 99], [5 + half * 1.5, 100]])).story).toEqual(["entry 100"]);
    expect((await follow(LONG, [[5 + half, 89], [5 + half * 1.5, 100]])).story).toEqual(["entry 100", "stopped 90"]);
  });

  it("closes the rest when a candle hits TP1 and ends beyond the new stop", () => {
    const active = applyEvent(startState({ ...LONG, expiresAt: "", salt: "" }), "entry", {
      at: "", price: "100", closedPercent: 0, resultAfterFees: null, text: null, seenOn: "1s", unclear: false,
    });
    const candle = { openTime: 0, open: 105, high: 111, low: 98, close: 99, volume: 1 };
    expect(eventsInCandle(active, candle, 105, "1s").map((e) => e.kind)).toEqual(["tp1", "breakeven"]);
    expect(eventsInCandle(active, { ...candle, close: 104 }, 105, "1s").map((e) => e.kind)).toEqual(["tp1"]);
  });
});

describe("gaps in price data", () => {
  const without = (missing: (interval: string, t: number) => boolean) => (s: CandleSource): CandleSource => ({
    range: async (i, a, b) => (await s.range(i, a, b)).filter((c) => !missing(i, c.openTime)),
    next: async (i, a) => {
      for (let t = a; t < a + 1000 * STEP[i]; t += STEP[i]) {
        const c = await s.next(i, t);
        if (c && !missing(i, c.openTime)) return c;
      }
      return null;
    },
  });

  it("falls back to the larger candle, and to the stop, when smaller ones are missing", async () => {
    const path: Path = [[5, 99], [60, 111], [65, 89]];
    const noSmall = without((i, t) => i !== "1h" && t >= T0 + 40 * MINUTE);
    const { story, events } = await follow(LONG, path, { change: noSmall });
    expect(story).toEqual(["entry 100", "stopped 90"]);
    expect(events[1]).toMatchObject({ unclear: true, seenOn: "1h" });
    expect((await follow(LONG, path)).story).toEqual(["entry 100", "tp1 110", "breakeven 89"]);
  });

  it("carries on after an outage and uses the first price afterwards", async () => {
    const outage = without((_, t) => t >= T0 + 30 * MINUTE && t < T0 + 200 * MINUTE);
    const { story, events } = await follow(LONG, [[5, 99], [100, 80]], { change: outage });
    expect(story).toEqual(["entry 100", "stopped 80"]);
    expect(Date.parse(events[1].at)).toBeGreaterThanOrEqual(T0 + 200 * MINUTE);
  });

  it("finds the same event wherever an outage falls within the hour", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://localhost/unused");
    vi.stubEnv("AUTH_SECRET", "x".repeat(32));
    vi.stubEnv("SITE_URL", "http://localhost:3100");
    for (let minute = 0; minute < 60; minute++) {
      const start = Date.UTC(2026, 0, 5, 10, minute);
      const at = (m: number) => start + m * MINUTE;
      const market = new FakeMarket();
      market.now = () => at(120);
      market.prices.BTCUSDT = [[0, 105], [at(5), 99], [at(40), 85]];
      market.outages = [[at(30), at(60)]];
      market.install();
      const plan = { ...LONG, expiresAt: new Date(at(600)).toISOString(), salt: "" };
      const { events } = await advance(startState(plan), 105, start, at(119), exchangeSource("BTCUSDT"));
      expect(events.map((e) => [e.kind, e.price, e.at]), `minute ${minute}`).toEqual([
        ["entry", "100", new Date(at(5)).toISOString()],
        ["stopped", "85", new Date(at(60)).toISOString()],
      ]);
    }
  });

  it("waits, and does not skip ahead, when the newest candles have not arrived", async () => {
    const late = without((_, t) => t >= T0 + 30 * MINUTE);
    const run = await follow(LONG, [[5, 99], [35, 111]], { change: late });
    expect(run.story).toEqual(["entry 100"]);
    expect(run.checkedUntil).toBeLessThanOrEqual(T0 + 31 * MINUTE);
    // An unfinished wait must not turn into "expired" while candles are missing.
    expect((await follow(LONG, [], { change: late })).story).toEqual([]);
  });

  it("stops with an error when the exchange contradicts itself", async () => {
    const cut = (s: CandleSource): CandleSource => ({ range: async (i, a, b) => (await s.range(i, a, b)).slice(0, 2), next: s.next });
    await expect(follow(LONG, [[5, 99]], { change: cut })).rejects.toThrow("incomplete");
  });
});

describe("results maths", () => {
  const fills = (list: [number, string][]) => list.map(([percent, price]) => ({ percent, price }));
  it.each([
    ["long", "100", [[100, "110"]], "0.0015", "0.098500"],
    ["long", "100", [[100, "100"]], "0.002", "-0.002000"],
    ["short", "100", [[100, "110"]], "0", "-0.100000"],
    ["short", "0.00001234", [[100, "0.00001111"]], "0.001", "0.098676"],
    ["long", "3", [[50, "4"], [25, "5"], [25, "6"]], "0", "0.583333"],
    ["long", "100", [[50, "110"], [50, "100"]], "0.002", "0.048000"],
    ["long", "100", [[100, "100"]], "0", "0.000000"],
  ] as const)("%s from %s, closed %j, fees %s: %s", (direction, entry, parts, fees, expected) => {
    expect(tradeResult(direction, entry, fills(parts as unknown as [number, string][]), fees)).toBe(expected);
  });
  it("writes tiny prices as plain digits", () => {
    expect([1.2e-7, 0.5, 64250.5].map(plain)).toEqual(["0.00000012", "0.5", "64250.5"]);
  });
  it("refuses any event after the end", () => {
    const end: Partial<SignalState> = { finishedAt: "2026" };
    expect(() => applyEvent({ ...startState({ ...LONG, expiresAt: "", salt: "" }), ...end }, "tp1", {} as never)).toThrow("finished");
  });
});
