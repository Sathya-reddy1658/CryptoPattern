import { afterEach, describe, expect, it, vi } from "vitest";
import type { Candle, PaperTrade } from "@/lib/contracts";
import { binanceFirstPrices } from "@/lib/live-prices/feeds";
import { accountOf } from "@/lib/paper/account";
import { applyCandle, closeTrade, editTrade, placeTrade } from "@/lib/paper/engine";
import { orderOf, planOf, reshaped, suggest, type Draft } from "@/lib/paper/plan";
import { aimPrice, atTargets, costsOf, exitFor, ifClosed, ifStopped, ifTargets, plannedLoss, riskShare, stopTooClose, targetFor, usualMove, verdictOf, whyOf } from "@/lib/paper/simple";

const T0 = Date.UTC(2026, 0, 5, 10);
const money = { balance: "10000", available: "10000" };
const draft = (d: Partial<Draft> = {}): Draft => ({ symbol: "BTCUSDT", side: "long", type: "market", price: "", sizing: "risk", amount: "1", leverage: 5, stop: "", targets: [], trail: true, signalId: null, setup: null, ...d });
/** One candle that touches exactly this price and nothing beyond it. */
const touch = (price: number, from: number, at = T0 + 60_000): Candle => ({ openTime: at, open: from, high: Math.max(price, from), low: Math.min(price, from), close: price, volume: 1 });
/** Real coins, from large to tiny prices, with how far each may move. */
const COINS: [number, number][] = [[48_262.01, 210], [3_301.5, 22], [142.37, 1.4], [0.6123, 0.006], [0.071234, 0.0011]];

/** What the ticket fills in when buy or sell is chosen. */
const filled = (d: Draft, market: number, swing: number, aim = 2): Draft => {
  const next = { ...d, stop: suggest({ ...d, stop: "" }, "stop", market, swing) };
  return { ...next, targets: [targetFor(next, market, aim)!] };
};

/** Places what the panel shows and lets the engine decide the end. */
function live(d: Draft, market: number, cash = money) {
  const plan = planOf(d, market, cash);
  const trade = placeTrade("id", orderOf(d, plan), { market: String(market), at: T0 });
  return { plan, trade };
}

describe("the ticket says what the engine does", () => {
  for (const [market, swing] of COINS)
    for (const side of ["long", "short"] as const)
      for (const leverage of [1, 3, 10])
        it(`${side} at ${market}, ${leverage}x`, () => {
          for (const [sizing, amount] of [["risk", "0.2"], ["percent", "25"], ["percent", "100"], ["usdt", "1000"]] as const)
            for (const aim of [1, 2, 3]) {
              const d = filled(draft({ side, sizing, amount, leverage }), market, swing, aim);
              const { plan, trade } = live(d, market);
              expect(plan.problem).toBeNull();
              if (sizing === "usdt") expect(plan.value).toBeCloseTo(1000 * leverage);
              if (sizing === "percent" && amount === "25") expect(Number(plan.margin)).toBe(2500);

              const lost = applyCandle(trade, touch(Number(d.stop), market), "1s");
              expect(lost.fills.at(-1)!.kind).toBe("stop");
              // The ticket shows cents. The engine rounds every fee and price against the person, so a cent of difference is allowed.
              const room = 0.011;
              expect(Math.abs(-Number(lost.realised) - plan.risk!)).toBeLessThan(room);
              if (sizing === "risk" && !plan.capped) expect(Math.abs(plan.risk! - 20)).toBeLessThan(0.05);

              const won = applyCandle(trade, touch(Number(d.targets[0]), market), "1s");
              expect(won.status).toBe("closed");
              expect(Math.abs(Number(won.realised) - plan.reward!)).toBeLessThan(room);
              // "Twice the risk" is really twice, after fees, apart from rounding the price.
              expect(Math.abs(plan.ratio! - aim)).toBeLessThan(0.02);
            }
        });

  it("does not call a distance usual before there are candles to judge by", () => {
    const bars = Array.from({ length: 40 }, (_, i): Candle => ({ openTime: T0 + i * 60_000, open: 100, high: 101, low: 100, close: 100, volume: 1 }));
    expect(usualMove([])).toBe(0);
    expect(usualMove(bars.slice(0, 1))).toBe(0);
    expect(usualMove(bars)).toBeCloseTo(3);
    // Without candles the stop stands at the smallest distance.
    expect(Number(suggest(draft({ leverage: 1 }), "stop", 100, 0))).toBeCloseTo(99.6);
    expect(Number(suggest(draft({ leverage: 1 }), "stop", 100, usualMove(bars)))).toBeCloseTo(97);
  });

  it("shows a worked example: 1% of 10,000 with a stop 1% below 100", () => {
    const d = draft({ stop: "99", leverage: 2, targets: [targetFor(draft({ stop: "99" }), 100)!] });
    const plan = planOf(d, 100, money);
    // Entry 100.02, stop fills at 98.9802: 1.0396% of price, plus 0.05% and 0.0495% in fees = 1.1385% of the position.
    expect(plan.value).toBeCloseTo(100 / 0.011385, -1);
    expect(plan.risk!).toBeCloseTo(100, 1);
    expect(plan.reward!).toBeCloseTo(200, 0);
  });

  it("suggests a stop before liquidation at every leverage", () => {
    for (let leverage = 1; leverage <= 20; leverage++)
      for (const side of ["long", "short"] as const) expect(planOf(filled(draft({ side, leverage, amount: "0.5" }), 100, 9), 100, money).problem, `${side} ${leverage}x`).toBeNull();
  });

  it("says the true, smaller loss when the money does not allow the whole size", () => {
    const poor = { balance: "10000", available: "200" };
    const d = draft({ amount: "2", stop: "99.6" });
    const { plan, trade } = live(d, 100, poor);
    expect(plan.capped).toBe(true);
    expect(plan.risk!).toBeLessThan(200);
    expect(-Number(applyCandle(trade, touch(99.6, 100), "1s").realised)).toBeCloseTo(plan.risk!, 1);
  });

  it("suggests no target without a stop or a price", () => {
    expect(targetFor(draft(), 100)).toBeNull();
    expect(targetFor(draft({ stop: "99" }), null)).toBeNull();
    expect(targetFor(draft({ stop: "101" }), 100)).toBeNull();
  });

  it("turns the trade round and changes its kind at the same distances", () => {
    const long = draft({ stop: "98", targets: ["104"] });
    expect(reshaped(long, { side: "short" }, 100, 1)).toMatchObject({ side: "short", type: "market", price: "", stop: "102", targets: ["96"] });
    // A limit waits a little below the price, a stop order a little above it.
    const limit = reshaped(long, { type: "limit" }, 100, 1);
    expect(limit).toMatchObject({ type: "limit", price: "99", stop: "97", targets: ["103"] });
    expect(reshaped(long, { type: "stop" }, 100, 1)).toMatchObject({ price: "101", stop: "99", targets: ["105"] });
    expect(reshaped(limit, { type: "market" }, 100, 1)).toMatchObject({ price: "", stop: "98", targets: ["104"] });
    // Selling waits above the price.
    expect(reshaped(limit, { side: "short" }, 100, 1)).toMatchObject({ price: "101", stop: "103", targets: ["97"] });
    expect(reshaped(long, { side: "long" }, 100, 1)).toBe(long);
  });

  it("knows the loss and gain of a limit order that fills at its own price", () => {
    const d = filled(draft({ type: "limit", price: "99", leverage: 1, sizing: "percent", amount: "25" }), 100, 1);
    const plan = planOf(d, 100, money);
    expect(plan.entry).toBe(99);
    expect(plan.problem).toBeNull();
    expect(Math.abs(plan.ratio! - 2)).toBeLessThan(0.02);
  });

  it("turns an amount in USDT into the same loss", () => {
    const d = draft({ amount: riskShare(75, "9876.54"), stop: "99" });
    expect(planOf(d, 100, { balance: "9876.54", available: "9876.54" }).risk!).toBeCloseTo(75, 1);
  });

  it("notices a stop that the price has reached or passed", () => {
    const at = (stop: string, side: "long" | "short", market: number) => {
      const d = draft({ stop, side });
      return stopTooClose(d, planOf(d, market, money));
    };
    expect(at("99", "long", 100)).toBe(false);
    expect(at("99.99", "long", 100)).toBe(true);
    expect(at("101", "long", 100)).toBe(true);
    expect(at("101", "short", 100)).toBe(false);
    expect(at("99", "short", 100)).toBe(true);
  });

  it("puts a target at a positive price even when the stop is very wide", () => {
    expect(aimPrice("short", 100, 0.0005, 0.6, 3)).toBeGreaterThan(0);
  });
});

describe("a running trade: what it can still lose or make", () => {
  const order = (side: "long" | "short", targets: { price: string; share: number }[], stop: string) => ({
    symbol: "BTCUSDT", side, type: "market" as const, price: null, margin: "1000", leverage: 5, stop, targets, trail: false, signalId: null, setup: null,
  });
  const cases: [string, PaperTrade][] = (["long", "short"] as const).map((side) => {
    const s = side === "long" ? 1 : -1;
    return [side, placeTrade("id", order(side, [{ price: String(100 + 2 * s), share: 50 }, { price: String(100 + 4 * s), share: 50 }], String(100 - s)), { market: "100", at: T0 })];
  });

  it.each(cases)("%s: equals the engine, also after a part was closed and after the stop moved", (side, trade) => {
    const s = side === "long" ? 1 : -1;
    const stopped = (t: PaperTrade) => Number(applyCandle(t, touch(Number(t.stop), Number(t.stop) + 0.2 * s), "1s").realised);
    const wonAll = (t: PaperTrade) => {
      const last = applyCandle(t, touch(100 + 4 * s, 100), "1s");
      expect(last.status).toBe("closed");
      return Number(last.realised);
    };
    expect(ifStopped(trade)!).toBeCloseTo(stopped(trade), 2);
    expect(ifTargets(trade)!).toBeCloseTo(wonAll(trade), 2);

    const half = closeTrade(trade, 50, { market: String(100 + s), at: T0 + 1000 }, "a");
    expect(ifStopped(half)!).toBeCloseTo(stopped(half), 2);
    expect(ifTargets(half)!).toBeCloseTo(wonAll(half), 2);

    const moved = editTrade(half, { stop: String(100 + 0.5 * s) }, { market: String(100 + s), at: T0 + 2000 });
    expect(ifStopped(moved)!).toBeCloseTo(stopped(moved), 2);
    expect(ifStopped(half, String(100 + 0.5 * s))!).toBeCloseTo(ifStopped(moved)!, 6);

    const first = applyCandle(trade, touch(100 + 2 * s, 100), "1s");
    expect(first.targets[0].hitAt).not.toBeNull();
    expect(ifStopped(first)!).toBeCloseTo(stopped(first), 2);
    expect(ifTargets(first)!).toBeCloseTo(wonAll(first), 2);
  });

  it.each(cases)("%s: the planned loss is what the first stop costs, whatever happened later", (side, trade) => {
    const s = side === "long" ? 1 : -1;
    const lost = applyCandle(trade, touch(100 - s, 100), "1s");
    expect(plannedLoss(trade)!).toBeCloseTo(-Number(lost.realised), 2);
    const moved = editTrade(trade, { stop: String(100 + 0.5 * s) }, { market: String(100 + s), at: T0 + 1000 });
    expect(plannedLoss(moved)!).toBeCloseTo(-Number(lost.realised), 2);
    expect(accountOf([lost], "2026-01-05T10:00:00.000Z").balance).toBe(String(Number((10_000 + Number(lost.realised)).toFixed(8))));
  });

  it.each(cases)("%s: each target line shows its own part, and the last one the end of the trade", (_side, trade) => {
    const ahead = (t: PaperTrade) => t.targets.filter((x) => x.hitAt === null).map((x) => Number(x.price));
    const parts = atTargets(trade, ahead(trade));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(ifTargets(trade)!, 6);
    let t = trade;
    while (ahead(t).length > 1) t = applyCandle(t, touch(ahead(t)[0], 100), "1s");
    expect(atTargets(t, ahead(t))).toHaveLength(1);
    expect(atTargets(t, ahead(t))[0]).toBeCloseTo(ifTargets(t)!, 6);
  });

  it.each(["long", "short"] as const)("%s: a trade without a stop gets a first stop and target the engine accepts", (side) => {
    const s = side === "long" ? 1 : -1;
    const bare = placeTrade("id", { ...order("long", [], "99"), side, stop: null }, { market: "100", at: T0 });
    const stop = exitFor(bare, "stop", 100);
    expect((100 - Number(stop)) * s).toBeGreaterThan(0);
    const safe = editTrade(bare, { stop }, { market: "100", at: T0 + 1000 });
    expect(ifStopped(safe)!).toBeLessThan(0);
    const target = exitFor(safe, "target", 100);
    expect((Number(target) - 100) * s).toBeGreaterThan(0);
    const both = editTrade(safe, { targets: [{ price: target, share: 100 }] }, { market: "100", at: T0 + 2000 });
    expect(ifTargets(both)!).toBeGreaterThan(0);
  });

  it("says why a trade ended, in the direction the price really went", () => {
    const open = (side: "long" | "short", extra = {}) => placeTrade("id", { ...order(side, [{ price: side === "long" ? "104" : "96", share: 100 }], side === "long" ? "98" : "102"), ...extra }, { market: "100", at: T0 });
    const byHand = (side: "long" | "short", price: number, id = "a") => whyOf(closeTrade(open(side), 100, { market: String(price), at: T0 + 5000 }, id));
    const hit = (side: "long" | "short", price: number) => whyOf(applyCandle(open(side), touch(price, 100), "1s"));
    expect(hit("long", 104)).toEqual({ why: "target", rose: true });
    expect(hit("long", 98)).toEqual({ why: "stop", rose: false });
    expect(hit("short", 96)).toEqual({ why: "target", rose: false });
    expect(hit("short", 102)).toEqual({ why: "stop", rose: true });
    expect(byHand("long", 102)).toEqual({ why: "with", rose: true });
    expect(byHand("long", 99)).toEqual({ why: "against", rose: false });
    expect(byHand("short", 99)).toEqual({ why: "with", rose: false });
    expect(byHand("short", 101)).toEqual({ why: "against", rose: true });
    expect(byHand("long", 100.01)?.why).toBe("flat");
    expect(byHand("long", 102, "day-over")?.why).toBe("day");
    expect(whyOf(open("long"))).toBeNull();
  });

  it("picks the honest sentence for every way a trade can end", () => {
    const at = (price: number, t = T0 + 5000) => ({ market: String(price), at: t });
    const open = (extra = {}) => placeTrade("id", { ...order("long", [{ price: "104", share: 100 }], "98"), ...extra }, { market: "100", at: T0 });
    const end = (t: PaperTrade, price: number, from = 100) => verdictOf(applyCandle(t, touch(price, from), "1s"));
    const move = (stop: string, now = 100) => editTrade(open(), { stop }, at(now, T0 + 1000));
    expect(end(open(), 104)).toBe("win");
    expect(end(open(), 98)).toBe("planned");
    expect(verdictOf(closeTrade(open(), 100, at(99), "a"))).toBe("early");
    expect(verdictOf(closeTrade(open(), 100, at(100.09), "a"))).toBe("even");
    expect(end(move("99"), 99)).toBe("raised");
    expect(end(move("96"), 96)).toBe("wide");
    expect(verdictOf(closeTrade(open({ stop: null }), 100, at(97), "a"))).toBe("noStop");
    // The price jumps over the stop, so the fill is worse than planned.
    expect(verdictOf(applyCandle(open(), { ...touch(95, 95), open: 95, high: 95 }, "1s"))).toBe("more");
    const risky = open({ stop: null, leverage: 20 });
    expect(end(risky, 80)).toBe("wiped");
  });

  it("never shows a loss beyond the money set aside, and nothing without a stop or targets", () => {
    const bare = placeTrade("id", { ...order("long", [], "99"), stop: null, leverage: 20 }, { market: "100", at: T0 });
    expect(ifStopped(bare)).toBeNull();
    expect(ifTargets(bare)).toBeNull();
    expect(plannedLoss(bare)).toBeNull();
    expect(ifStopped(bare, "50")!).toBeCloseTo(Number(bare.realised) - Number(bare.margin), 6);
  });
});

describe("first prices for the coin list", () => {
  afterEach(() => void vi.unstubAllGlobals());
  it("reads every coin from one answer and leaves out what is not a price", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return Response.json([
        { symbol: "BTCUSDT", lastPrice: "48000.10", openPrice: "50000", closeTime: 1_798_000_000_000 },
        { symbol: "ETHUSDT", lastPrice: "0.00", openPrice: "0.00", closeTime: 1_798_000_000_000 },
      ]);
    });
    const list = await binanceFirstPrices(["BTCUSDT", "ETHUSDT"]);
    expect(asked).toHaveLength(1);
    expect(decodeURIComponent(asked[0])).toContain('symbols=["BTCUSDT","ETHUSDT"]');
    expect(list).toEqual([{ kind: "ticker", symbol: "BTCUSDT", price: 48000.1, change24h: 48000.1 / 50000 - 1, at: 1_798_000_000_000 }]);
  });
});

describe("running and finished trades in one sentence", () => {
  for (const [market, swing] of COINS)
    for (const side of ["long", "short"] as const) {
      const base = draft({ side });
      const d = filled(base, market, swing);
      const later = Number((market * (side === "long" ? 1.0007 : 0.9993)).toPrecision(8));
      const moved = Math.abs(later - market);

      it(`"if you close now" is what closing gives, ${side} at ${market}`, () => {
        const { trade } = live(d, market);
        for (const price of [market, later]) {
          const closed = closeTrade(trade, 100, { market: String(price), at: T0 + 30_000 }, "a");
          expect(Math.abs(Number(closed.realised) - ifClosed(trade, price)!)).toBeLessThan(0.011);
        }
        // Also with a part closed before.
        const half = closeTrade(trade, 50, { market: String(market), at: T0 + 10_000 }, "h");
        const rest = closeTrade(half, 100, { market: String(later), at: T0 + 30_000 }, "r");
        expect(Math.abs(Number(rest.realised) - ifClosed(half, later)!)).toBeLessThan(0.021);
      });

      it(`fees, price difference and market add up, ${side} at ${market}`, () => {
        const { trade } = live(d, market);
        const same = costsOf(closeTrade(trade, 100, { market: String(market), at: T0 + 30_000 }, "a"));
        // The price did not move, so all of the loss is costs. Rounding to the coin's price step is part of the gap.
        const step = 2 * Number(trade.qty) * (market >= 100 ? 0.01 : market >= 1 ? 0.0001 : 0.000001);
        expect(Math.abs(same.move)).toBeLessThan(step + 0.02);
        const won = costsOf(closeTrade(trade, 100, { market: String(later), at: T0 + 30_000 }, "a"));
        expect(Math.abs(won.move - moved * Number(trade.qty))).toBeLessThan(step + 0.02);
        expect(won.fees).toBeGreaterThan(0);
        expect(won.gap).toBeGreaterThan(0);
      });

      it(`a target fills at its own price, so only the entry has a price difference, ${side} at ${market}`, () => {
        const { trade } = live(d, market);
        const hit = applyCandle(trade, touch(Number(d.targets[0]), market), "1s");
        expect(hit.status).toBe("closed");
        const c = costsOf(hit);
        expect(c.gap).toBeLessThan(Number(trade.qty) * market * 0.0002 * 1.2);
        expect(c.move - c.fees - c.gap).toBeCloseTo(Number(hit.realised), 6);
      });
    }
});
