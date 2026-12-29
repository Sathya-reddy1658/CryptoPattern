import { describe, expect, it } from "vitest";
import type { Candle } from "@/lib/contracts";
import { applyCandle, closeTrade, placeTrade, slipped } from "@/lib/paper/engine";
import { orderOf, planOf, type Draft } from "@/lib/paper/plan";
import { filmOf, filmRange, FILM_STEPS, gainArea, lossArea, shapeOfPlan, shapeOfResult, shapeOfTrade, tradeAfter, widthOf } from "@/lib/paper/shape";
import { resized, simplify } from "@/lib/paper/simple";

const T0 = Date.UTC(2026, 0, 5, 10);
const money = { balance: "10000", available: "10000" };
const draft = (d: Partial<Draft> = {}): Draft => ({ symbol: "BTCUSDT", side: "long", type: "market", price: "", sizing: "risk", amount: "1", leverage: 5, stop: "", targets: [], trail: false, signalId: null, setup: null, ...d });
const touch = (price: number, from: number, at: number): Candle => ({ openTime: at, open: from, high: Math.max(price, from), low: Math.min(price, from), close: price, volume: 1 });
const place = (d: Draft, market = 100) => placeTrade("id", orderOf(d, planOf(d, market, money)), { market: String(market), at: T0 });
const beforeFees = (t: ReturnType<typeof place>) => t.fills.reduce((sum, f) => sum + Number(f.pnl), 0);

describe("the shape of a trade is its money", () => {
  for (const side of ["long", "short"] as const) {
    const s = side === "long" ? 1 : -1;
    const p = (move: number) => String(100 + move * s);

    it(`${side}: the red area is the loss at the stop price and the green one the gain, before fees`, () => {
      const d = draft({ side, stop: p(-2), targets: [p(2), p(4), p(6)] });
      const t = place(d);
      const shape = shapeOfTrade(t)!;
      const lost = applyCandle(t, touch(Number(p(-2)), 100, T0 + 60_000), "1s");
      // The area ends at the line. The engine fills a stop a little worse than that, and the figure on the area counts it.
      const slip = Math.abs(Number(slipped(p(-2), side === "short")) - Number(p(-2))) * shape.qty;
      expect(lossArea(shape) + slip).toBeCloseTo(-beforeFees(lost), 5);
      const won = applyCandle(t, touch(Number(p(6)), 100, T0 + 60_000), "1s");
      expect(won.status).toBe("closed");
      expect(gainArea(shape)).toBeCloseTo(beforeFees(won), 1);
    });

    it(`${side}: the plan has the same shape as the trade it becomes`, () => {
      const d = draft({ side, stop: p(-2), targets: [p(3), p(5)] });
      const [a, b] = [shapeOfPlan(d, planOf(d, 100, money))!, shapeOfTrade(place(d))!];
      expect(a.entry).toBeCloseTo(b.entry, 6);
      expect(a.floor).toBe(b.floor);
      expect(lossArea(a) / lossArea(b)).toBeCloseTo(1, 3);
      expect(gainArea(a) / gainArea(b)).toBeCloseTo(1, 3);
    });

    it(`${side}: the shape of a finished trade is its result before fees`, () => {
      const start = place(draft({ side, stop: p(-2), targets: [p(2), p(4)] }));
      const one = applyCandle(start, touch(Number(p(2)), 100, T0 + 60_000), "1s");
      const mixed = applyCandle(one, touch(Number(p(-2)), Number(p(2)), T0 + 120_000), "1s");
      const lost = applyCandle(start, touch(Number(p(-2)), 100, T0 + 60_000), "1s");
      const won = applyCandle(start, touch(Number(p(4)), 100, T0 + 60_000), "1s");
      for (const t of [mixed, lost, won]) {
        expect(t.status).toBe("closed");
        const shape = shapeOfResult(t)!;
        expect(gainArea(shape) - lossArea(shape)).toBeCloseTo(beforeFees(t), 2);
      }
    });
  }

  it("gets wider, not larger, when the stop comes closer at the same risk", () => {
    const shapes = ["96", "98", "99"].map((stop) => {
      const d = simplify(draft({ stop }), 2, 100, money);
      return shapeOfPlan(d, planOf(d, 100, money))!;
    });
    expect(shapes[1].qty).toBeGreaterThan(shapes[0].qty);
    expect(shapes[2].qty).toBeGreaterThan(shapes[1].qty);
    // Fees weigh more on a larger position, so the area before fees never grows.
    for (const s of shapes) expect(lossArea(s)).toBeLessThanOrEqual(100);
    expect(lossArea(shapes[2])).toBeLessThan(lossArea(shapes[0]));
  });

  it("draws the same money with the same number of pixels at every scale", () => {
    for (const perPixel of [0.01, 0.2, 3]) expect((2 / perPixel) * widthOf(50, perPixel, 7)).toBeCloseTo(100 * 7);
  });

  it("becomes narrower when a part is closed", () => {
    const t = place(draft({ stop: "98", targets: ["104"] }));
    const half = closeTrade(t, 50, { market: "101", at: T0 + 1000 }, "a");
    expect(shapeOfTrade(half)!.qty / shapeOfTrade(t)!.qty).toBeCloseTo(0.5, 3);
  });

  it("goes down to liquidation without a stop, and shows no loss once the stop is past the entry", () => {
    const bare = place(draft({ sizing: "usdt", amount: "100", leverage: 10, targets: ["104"] }));
    expect(shapeOfTrade(bare)).toMatchObject({ bare: true, floor: Number(bare.liquidation) });
    const safe = { ...place(draft({ stop: "98", targets: ["104"] })), stop: "101" };
    expect(shapeOfTrade(safe)!.floor).toBeNull();
    expect(lossArea(shapeOfTrade(safe)!)).toBe(0);
  });

  it("follows a line that is being dragged", () => {
    const t = place(draft({ stop: "98", targets: ["104"] }));
    const s = shapeOfTrade(t, (key, price) => (key === "stop" ? 97 : key === "t0" ? 106 : Number(price)))!;
    expect([s.floor, s.steps[0].to]).toEqual([97, 106]);
  });
});

describe("pulling the size", () => {
  const usdt = (share: string) => Number(share) * 100;
  it("goes in whole USDT, and in fives from 50", () => {
    expect(usdt(resized(draft(), 1.23, "10000"))).toBeCloseTo(125);
    expect(usdt(resized(draft({ amount: "0.3" }), 1.11, "10000"))).toBeCloseTo(33);
  });
  it("always changes something with a key, and comes to an end", () => {
    for (let amount = 1; amount < 300; amount++) {
      const d = draft({ amount: String(amount / 100) });
      expect(usdt(resized(d, 1.1, "10000", 1))).toBeGreaterThan(amount);
      if (amount > 1) expect(usdt(resized(d, 0.9, "10000", -1))).toBeLessThan(amount);
    }
    expect(resized(draft(), 500, "10000")).toBe("10");
    expect(usdt(resized(draft(), 0.0001, "10000"))).toBeCloseTo(1);
  });
  it("leaves an unreadable amount alone and keeps a share of the money within 100", () => {
    expect(resized(draft({ amount: "" }), 2, "10000")).toBe("");
    expect(resized(draft({ sizing: "percent", amount: "80" }), 2, "10000")).toBe("100");
    expect(resized(draft({ sizing: "usdt", amount: "500" }), 1.5, "10000")).toBe("750");
  });
});

describe("a finished trade, played again", () => {
  const start = place(draft({ stop: "98", targets: ["102", "104"] }));
  const one = applyCandle(start, touch(102, 100, T0 + 60_000), "1m");
  const done = applyCandle(one, touch(98, 102, T0 + 3_600_000), "1m");

  it("picks the smallest candles that fit and begins before the entry", () => {
    const film = filmOf(done)!;
    expect(film.step).toBe("1m");
    expect(film.from).toBeLessThanOrEqual(T0 - 29 * FILM_STEPS["1m"]);
    expect(film.to).toBe(Date.parse(done.fills.at(-1)!.at));
    expect((film.to - film.from) / FILM_STEPS[film.step]).toBeLessThan(155);
    expect(filmOf(start)).toBeNull();
    const at = (ms: number) => filmOf({ ...done, fills: [done.fills[0], { ...done.fills[1], at: new Date(T0 + ms).toISOString() }] })!.step;
    expect([at(40_000), at(8 * 3_600_000), at(9 * 86_400_000)]).toEqual(["1s", "5m", "4h"]);
    // Market replay has no candles smaller than a minute.
    const short = { ...done, fills: [done.fills[0], { ...done.fills[1], at: new Date(T0 + 40_000).toISOString() }] };
    expect(filmOf(short, "1m")!.step).toBe("1m");
  });

  it("shows the trade as it stood after each fill", () => {
    expect(done.status).toBe("closed");
    const first = tradeAfter(done, 1);
    expect(first).toMatchObject({ status: "open", stop: "98" });
    expect(Number(first.remaining)).toBeCloseTo(Number(done.qty));
    expect(first.targets.map((t) => t.hitAt)).toEqual([null, null]);
    const second = tradeAfter(done, 2);
    expect(Number(second.remaining)).toBeCloseTo(Number(one.remaining));
    expect(second.targets.map((t) => t.hitAt !== null)).toEqual([true, false]);
    expect(tradeAfter(done, done.fills.length).status).toBe("closed");
  });

  it("holds candles and near levels, and leaves out one that would flatten the candles", () => {
    const bars = [touch(101, 100, T0)];
    const [low, high] = filmRange(bars, [100, 99, 102, 150]);
    expect(low).toBeLessThan(99);
    expect(high).toBeGreaterThan(102);
    expect(high).toBeLessThan(110);
  });
});
