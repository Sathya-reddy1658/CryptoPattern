import { describe, expect, it } from "vitest";
import type { Candle, PaperOrderInput, PaperTrade } from "@/lib/contracts";
import { accountOf, checkBalance, openProfit, thin } from "@/lib/paper/account";
import { dec, div, mul, round, text } from "@/lib/paper/decimal";
import {
  applyCandle,
  cancelTrade,
  checkOrder,
  closeTrade,
  editTrade,
  followTrade,
  largestMargin,
  liquidationPrice,
  PaperProblem,
  placeTrade,
  reserveFor,
  slipped,
  type CandleSource,
  type Step,
} from "@/lib/paper/engine";
import { wipeOutPrice } from "@/lib/ui/money";
import { FakeMarket } from "./market";

const T0 = Date.UTC(2026, 0, 5, 10, 0, 0);
const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const STEP = { "1h": HOUR, "1m": MIN, "1s": SEC };

/** The market as [time, price] steps. Candles of all sizes come from the same prices. */
function market(prices: [number, number][], until = Infinity, outages: [number, number][] = []) {
  const fake = new FakeMarket();
  fake.prices.X = prices;
  fake.outages = outages;
  const list = (interval: Step, from: number, to: number) => {
    const out: Candle[] = [];
    const step = STEP[interval];
    for (let t = Math.ceil(from / step) * step; t < to && t + step <= until; t += step)
      if (!outages.some(([a, b]) => t >= a && t + step <= b)) out.push(fake.candle("X", t, step));
    return out;
  };
  const asked: string[] = [];
  const source: CandleSource = {
    range: async (i, from, to) => (asked.push(i), list(i, from, to)),
    next: async (i, from) => list(i, from, Math.min(until, from + 400 * STEP[i]))[0] ?? null,
  };
  return { source, asked };
}

const order = (o: Partial<PaperOrderInput> = {}): PaperOrderInput => ({
  symbol: "BTCUSDT",
  side: "long",
  type: "market",
  price: null,
  margin: "1000",
  leverage: 1,
  stop: null,
  targets: [],
  trail: false,
  signalId: null,
  setup: null,
  ...o,
});
const place = (o: Partial<PaperOrderInput> = {}, price = "100", at = T0) => placeTrade("id", order(o), { market: price, at });
const problem = (run: () => unknown) => {
  try {
    run();
  } catch (e) {
    if (e instanceof PaperProblem) return e.problem;
    throw e;
  }
  return null;
};
const kinds = (t: PaperTrade) => t.fills.map((f) => (f.target ? `tp${f.target}` : f.kind));
const candle = (open: number, high: number, low: number, close: number, openTime = T0 + HOUR): Candle => ({ openTime, open, high, low, close, volume: 1 });
/** Money never appears or disappears: the trade's result is the sum of its parts. */
const balanced = (t: PaperTrade) =>
  expect(t.fills.reduce((s, f) => s + dec(f.pnl) - dec(f.fee), BigInt(0))).toBe(dec(t.realised));

describe("exact decimals", () => {
  it("has none of the usual computer rounding", () => {
    expect(text(dec("0.1") + dec("0.2"))).toBe("0.3");
    expect(text(mul(dec("1.1"), dec("1.1")))).toBe("1.21");
    expect(text(dec("-0.05"))).toBe("-0.05");
    expect(text(dec("90071992547409.930000000001"))).toBe("90071992547409.930000000001");
  });
  it("rounds against the trader", () => {
    expect(text(round(dec("-1.005"), 2))).toBe("-1.01");
    expect(text(round(dec("1.009"), 2))).toBe("1");
    expect(text(round(dec("1.001"), 2, "ceil"))).toBe("1.01");
    expect(text(div(dec("-1"), dec("3")))).toBe("-0.333333333334");
  });
});

describe("worked examples", () => {
  it("long, 10x, 1,000 USDT at 50,000, closed 2% higher", () => {
    // Fill 50,000 × 1.0002 = 50,010. Position 10,000 / 50,010 = 0.199960007998… coins, cut to 8 places.
    const t = place({ leverage: 10 }, "50000");
    expect(t).toMatchObject({ status: "open", entry: "50010" });
    expect(t.qty).toBe("0.19996");
    // Value 0.19996 × 50,010 = 9,999.9996. Margin a tenth: 999.99996. Fee 0.05%: 4.9999998.
    expect(t).toMatchObject({ margin: "999.99996", fees: "4.9999998", realised: "-4.9999998" });
    // Liquidation 50,010 × (1 − 0.1 + 0.005) = 45,259.05
    expect(t.liquidation).toBe("45259.05");
    // Sells at 51,000 × 0.9998 = 50,989.8. Profit 0.19996 × 979.8 = 195.920808. Fee 0.19996 × 50,989.8 × 0.05% = 5.0979602.
    const done = closeTrade(t, 100, { market: "51000", at: T0 + MIN }, "a");
    expect(done).toMatchObject({ status: "closed", remaining: "0", margin: "0" });
    expect(done.fills[1]).toMatchObject({ price: "50989.8", pnl: "195.920808", fee: "5.09796021" });
    expect(done.realised).toBe("185.82284799");
    balanced(done);
  });

  it("short, 5x, 500 USDT at 2,000, closed 3% lower", () => {
    // Sells at 1,999.6. 2,500 / 1,999.6 = 1.25025005 coins. Liquidation 1,999.6 × 1.195 = 2,389.522, shown as 2,389.52.
    const t = place({ side: "short", margin: "500", leverage: 5 }, "2000");
    expect(t).toMatchObject({ entry: "1999.6", qty: "1.25025005", liquidation: "2389.52" });
    // Buys back at 1,940 × 1.0002 = 1,940.388, rounded up to 1,940.39. Profit 1.25025005 × 59.21.
    const done = closeTrade(t, 100, { market: "1940", at: T0 + MIN }, "a");
    expect(done.fills[1]).toMatchObject({ price: "1940.39", pnl: "74.02730546" });
    balanced(done);
  });

  it("uses the same liquidation formula as the site's calculators", () => {
    for (const side of ["long", "short"] as const)
      for (const leverage of [1, 2, 3, 5, 10, 20]) {
        const [mine, site] = [liquidationPrice("64000", leverage, side), wipeOutPrice(64000, leverage, side)];
        if (site === null) expect(mine).toBeNull();
        else expect(Number(mine)).toBeCloseTo(site, 1);
      }
  });

  it("a market order never fills at a better price than the market", () => {
    expect(slipped("100", true)).toBe("100.02");
    expect(slipped("100", false)).toBe("99.98");
    expect(Number(slipped("0.123456", true))).toBeGreaterThan(0.123456);
  });

  it("holds back enough for the largest entry fee, and the largest order fits exactly", () => {
    expect(text(reserveFor("1000", 10))).toBe("1005");
    const most = largestMargin("10000", 20);
    expect(problem(() => checkBalance([], most, 20))).toBeNull();
    expect(problem(() => checkBalance([], text(dec(most) + dec("0.01")), 20))).toBe("balance");
  });
});

describe("what is refused", () => {
  const check = (o: Partial<PaperOrderInput>, price = "100") => problem(() => checkOrder(order(o), price));
  it("exits on the wrong side", () => {
    expect(check({ stop: "101" })).toBe("stop-side");
    expect(check({ side: "short", stop: "99" })).toBe("stop-side");
    expect(check({ targets: [{ price: "99", share: 100 }] })).toBe("target-side");
    expect(check({ targets: [{ price: "120", share: 50 }, { price: "110", share: 50 }] })).toBe("target-order");
    expect(check({ targets: [{ price: "110", share: 50 }] })).toBe("target-shares");
    expect(check({ stop: "95", targets: [{ price: "110", share: 50 }, { price: "120", share: 50 }] })).toBeNull();
  });
  it("a stop that liquidation would beat", () => {
    expect(check({ leverage: 10, stop: "90" })).toBe("stop-behind-liquidation");
    expect(check({ leverage: 10, stop: "91" })).toBeNull();
    expect(check({ side: "short", leverage: 20, stop: "105" })).toBe("stop-behind-liquidation");
  });
  it("odd sizes, prices and leverage", () => {
    expect(check({ margin: "9" })).toBe("too-small");
    expect(check({ margin: "1", leverage: 10 })).toBeNull();
    expect(check({ leverage: 21 })).toBe("leverage");
    expect(check({ leverage: 1.5 })).toBe("leverage");
    expect(check({ type: "limit" })).toBe("price-missing");
    expect(check({ type: "limit", price: "5" })).toBe("price-far");
    expect(check({ type: "stop", price: "99" })).toBe("stop-order-side");
    expect(check({ type: "stop", side: "short", price: "101" })).toBe("stop-order-side");
  });
});

describe("orders", () => {
  it("a limit long waits, then fills at its price with the lower fee", async () => {
    const t = place({ type: "limit", price: "95" });
    expect(t).toMatchObject({ status: "pending", entry: null, fills: [] });
    const { source } = market([[T0, 100], [T0 + 90 * MIN + 7 * SEC, 94]]);
    const early = await followTrade(t, T0 + 80 * MIN, source);
    expect(early.status).toBe("pending");
    const filled = await followTrade(early, T0 + 3 * HOUR, source);
    expect(filled).toMatchObject({ status: "open", entry: "95", openedAt: new Date(T0 + 90 * MIN + 7 * SEC).toISOString() });
    expect(filled.fees).toBe("0.2");
  });
  it("a limit short mirrors it", async () => {
    const t = place({ side: "short", type: "limit", price: "105" });
    const { source } = market([[T0, 100], [T0 + HOUR, 106]]);
    expect(await followTrade(t, T0 + 2 * HOUR, source)).toMatchObject({ status: "open", entry: "105" });
  });
  it("a limit order the market already offers fills at once, at the market", () => {
    expect(place({ type: "limit", price: "101" })).toMatchObject({ status: "open", entry: "100.02" });
    expect(place({ side: "short", type: "limit", price: "99" })).toMatchObject({ status: "open", entry: "99.98" });
  });
  it("a stop order fills when the price breaks through, a little worse", async () => {
    const { source } = market([[T0, 100], [T0 + 10 * MIN, 105]]);
    expect(await followTrade(place({ type: "stop", price: "105" }), T0 + HOUR, source)).toMatchObject({ entry: "105.03" });
    const down = market([[T0, 100], [T0 + 10 * MIN, 95]]);
    expect(await followTrade(place({ side: "short", type: "stop", price: "95" }), T0 + HOUR, down.source)).toMatchObject({ entry: "94.981" });
  });
  it("a stop order pays the first price after a jump", async () => {
    const { source } = market([[T0, 100], [T0 + 10 * MIN, 108]]);
    expect((await followTrade(place({ type: "stop", price: "105" }), T0 + HOUR, source)).entry).toBe("108.03");
  });
  it("a jump past the target does not sell below the market", async () => {
    const { source } = market([[T0, 100], [T0 + 10 * MIN, 110]]);
    const t = await followTrade(place({ type: "stop", price: "102", targets: [{ price: "105", share: 100 }] }), T0 + HOUR, source);
    expect(kinds(t)).toEqual(["entry", "tp1"]);
    expect(t.fills[1].price).toBe("109.97");
  });
  it("cancels only what is waiting, and twice is the same as once", () => {
    const t = cancelTrade(place({ type: "limit", price: "95" }), T0 + MIN);
    expect(t.status).toBe("cancelled");
    expect(cancelTrade(t, T0 + HOUR)).toBe(t);
    expect(problem(() => cancelTrade(place(), T0))).toBe("not-waiting");
  });
});

describe("following an open trade", () => {
  const three = [
    { price: "110", share: 50 },
    { price: "120", share: 25 },
    { price: "130", share: 25 },
  ];
  it("sells in parts at three targets", async () => {
    const { source } = market([[T0, 100], [T0 + HOUR, 111], [T0 + 2 * HOUR, 121], [T0 + 3 * HOUR, 131]]);
    const t = await followTrade(place({ stop: "90", targets: three }), T0 + 5 * HOUR, source);
    expect(kinds(t)).toEqual(["entry", "tp1", "tp2", "tp3"]);
    expect(t.status).toBe("closed");
    expect(t.fills.slice(1).reduce((s, f) => s + dec(f.qty), BigInt(0))).toBe(dec(t.qty));
    expect(t.fills.map((f) => f.price).slice(1)).toEqual(["110", "120", "130"]);
    balanced(t);
  });
  it("moves the stop to the entry after target 1 only when asked", async () => {
    const path = market([[T0, 100], [T0 + HOUR, 111], [T0 + 2 * HOUR, 99], [T0 + 4 * HOUR, 89]]);
    const moved = await followTrade(place({ stop: "90", targets: three, trail: true }), T0 + 5 * HOUR, path.source);
    expect(kinds(moved)).toEqual(["entry", "tp1", "stop"]);
    expect(moved.closedAt).toBe(new Date(T0 + 2 * HOUR).toISOString());
    const kept = await followTrade(place({ stop: "90", targets: three }), T0 + 5 * HOUR, path.source);
    expect(kept.closedAt).toBe(new Date(T0 + 4 * HOUR).toISOString());
  });
  it("a short stops out above", async () => {
    const { source } = market([[T0, 100], [T0 + 30 * MIN + 5 * SEC, 104], [T0 + 30 * MIN + 9 * SEC, 105]]);
    const t = await followTrade(place({ side: "short", stop: "105" }), T0 + HOUR, source);
    expect(t.fills[1]).toMatchObject({ kind: "stop", price: "105.03", at: new Date(T0 + 30 * MIN + 9 * SEC).toISOString(), seenOn: "1s" });
    expect(Number(t.realised)).toBeLessThan(0);
  });
  it("a jump past the stop fills at the first price after it", async () => {
    const { source } = market([[T0, 100], [T0 + HOUR, 85]]);
    const t = await followTrade(place({ stop: "95" }), T0 + 2 * HOUR, source);
    expect(t.fills[1]).toMatchObject({ kind: "stop", price: "84.983" });
  });
  it("after an exchange outage the first price counts too", async () => {
    const { source } = market([[T0, 100], [T0 + 2 * HOUR, 80]], Infinity, [[T0 + HOUR, T0 + 2 * HOUR]]);
    const t = await followTrade(place({ stop: "95" }), T0 + 3 * HOUR, source);
    expect(t.fills[1]).toMatchObject({ kind: "stop", price: "79.984", at: new Date(T0 + 2 * HOUR).toISOString() });
  });
  it("liquidation takes exactly the money set aside, long and short", async () => {
    for (const [side, price] of [["long", 89], ["short", 111]] as const) {
      const start = place({ side, leverage: 10 });
      const { source } = market([[T0, 100], [T0 + HOUR, price]]);
      const t = await followTrade(start, T0 + 2 * HOUR, source);
      expect(kinds(t)).toEqual(["entry", "liquidation"]);
      expect(t.fills[1]).toMatchObject({ pnl: `-${start.margin}`, fee: "0" });
      expect(dec(t.realised)).toBe(-dec(start.margin) - dec(start.fees));
      expect(openProfit(start, price)).toBe(-Number(start.margin));
    }
  });
  it("a jump past the stop and the liquidation price is a liquidation", async () => {
    const start = place({ leverage: 10, stop: "95" });
    const { source } = market([[T0, 100], [T0 + HOUR, 60]]);
    const t = await followTrade(start, T0 + 2 * HOUR, source);
    expect(kinds(t)).toEqual(["entry", "liquidation"]);
    expect(dec(t.realised)).toBe(-dec(start.margin) - dec(start.fees));
  });
  it("a 1x long cannot be liquidated, a 1x short can", async () => {
    expect(place().liquidation).toBeNull();
    expect(place({ side: "short" }).liquidation).toBe("199.46");
  });
});

describe("a candle that touches stop and target", () => {
  const plan = { stop: "95", targets: [{ price: "105", share: 100 }] };
  it("looks inside and finds the target came first", async () => {
    const at = T0 + HOUR + 10 * MIN;
    const { source, asked } = market([[T0, 100], [at, 106], [at + 20 * SEC, 94]]);
    const t = await followTrade(place(plan), T0 + 3 * HOUR, source);
    expect(kinds(t)).toEqual(["entry", "tp1"]);
    expect(t.fills[1].unclear).toBe(false);
    expect(asked).toContain("1s");
  });
  it("finds the stop came first", async () => {
    const at = T0 + HOUR + 10 * MIN;
    const { source } = market([[T0, 100], [at, 94], [at + 20 * SEC, 106]]);
    expect(kinds(await followTrade(place(plan), T0 + 3 * HOUR, source))).toEqual(["entry", "stop"]);
  });
  it("counts the stop when even one second holds both", async () => {
    const at = T0 + HOUR + 10 * MIN;
    const { source } = market([[T0, 100], [at + 100, 106], [at + 200, 94]]);
    const t = await followTrade(place(plan), T0 + 3 * HOUR, source);
    expect(kinds(t)).toEqual(["entry", "stop"]);
    expect(t.fills[1].unclear).toBe(true);
  });
  it("counts the stop when smaller candles are missing", async () => {
    const big = candle(100, 106, 94, 100);
    const source: CandleSource = { range: async (i) => (i === "1h" ? [big] : []), next: async () => null };
    const start = { ...place(plan), checkedUntil: T0 + HOUR };
    const t = await followTrade(start, T0 + 2 * HOUR, source);
    expect(t.fills[1]).toMatchObject({ kind: "stop", seenOn: "1h", unclear: true });
  });
  it("a target in the entry candle is not counted, a stop is", () => {
    const wait = place({ type: "limit", price: "98", ...plan });
    expect(kinds(applyCandle(wait, candle(100, 106, 97, 100), "1s"))).toEqual(["entry"]);
    const both = applyCandle(wait, candle(100, 106, 94, 100), "1s");
    expect(kinds(both)).toEqual(["entry", "stop"]);
    expect(both.fills[1].unclear).toBe(false);
  });
});

describe("site closed for days", () => {
  it("finds the same events however often it runs", async () => {
    const path: [number, number][] = [[T0, 100]];
    let [price, seed] = [100, 7];
    for (let t = T0 + 13 * SEC; t < T0 + 96 * HOUR; t += 97 * SEC) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      price = Math.max(20, price * (1 + (seed / 2147483648 - 0.5) * 0.01));
      path.push([t, Number(price.toFixed(2))]);
    }
    const { source } = market(path);
    for (const side of ["long", "short"] as const)
      for (const leverage of [1, 10]) {
        const sign = side === "long" ? 1 : -1;
        const start = place({
          side,
          leverage,
          stop: String(100 - 4 * sign),
          targets: [{ price: String(100 + 2 * sign), share: 50 }, { price: String(100 + 7 * sign), share: 50 }],
          trail: true,
        });
        const once = await followTrade(start, T0 + 96 * HOUR, source);
        let often = start;
        for (let t = T0; t <= T0 + 96 * HOUR; t += 37 * MIN + 11 * SEC) often = await followTrade(often, t, source);
        often = await followTrade(often, T0 + 96 * HOUR, source);
        expect({ ...often, checkedUntil: 0 }).toEqual({ ...once, checkedUntil: 0 });
        expect(once.fills.length).toBeGreaterThan(1);
        balanced(once);
      }
  });
  it("does not skip candles the exchange has not published yet", async () => {
    const path: [number, number][] = [[T0, 100], [T0 + 2 * HOUR + 5 * MIN, 90]];
    const late = await followTrade(place({ stop: "95" }), T0 + 4 * HOUR, market(path, T0 + 2 * HOUR).source);
    expect(late).toMatchObject({ status: "open", checkedUntil: T0 + 2 * HOUR });
    expect(kinds(await followTrade(late, T0 + 4 * HOUR, market(path).source))).toEqual(["entry", "stop"]);
  });
});

describe("managing a trade", () => {
  const now = { market: "104", at: T0 + MIN };
  it("closes part, then the rest, and the parts add up", () => {
    const t = place({ leverage: 5 });
    const half = closeTrade(t, 50, now, "a");
    expect(half).toMatchObject({ status: "open", liquidation: t.liquidation });
    expect(Math.abs(Number(half.remaining) * 2 - Number(t.qty))).toBeLessThan(2.1e-8);
    expect(Math.abs(Number(half.margin) * 2 - Number(t.margin))).toBeLessThan(1e-6);
    const done = closeTrade(half, 100, now, "b");
    expect(done).toMatchObject({ status: "closed", remaining: "0", margin: "0" });
    balanced(done);
  });
  it("a double tap closes once", () => {
    const half = closeTrade(place(), 50, now, "same");
    expect(closeTrade(half, 50, now, "same")).toBe(half);
  });
  it("shares the rest between targets after a partial close", async () => {
    const t = closeTrade(place({ targets: [{ price: "110", share: 50 }, { price: "120", share: 50 }] }), 50, now, "a");
    const { source } = market([[T0, 104], [T0 + HOUR, 111], [T0 + 2 * HOUR, 121]]);
    const done = await followTrade(t, T0 + 3 * HOUR, source);
    expect(kinds(done)).toEqual(["entry", "manual", "tp1", "tp2"]);
    expect(done.status).toBe("closed");
    balanced(done);
  });
  it("a moved stop is judged against the market now, not the entry", () => {
    const t = place({ leverage: 10, stop: "95" });
    expect(editTrade(t, { stop: "103" }, now).stop).toBe("103");
    expect(problem(() => editTrade(t, { stop: "105" }, now))).toBe("stop-side");
    expect(problem(() => editTrade(t, { stop: "90" }, now))).toBe("stop-behind-liquidation");
    expect(editTrade(t, { stop: null }, now).stop).toBeNull();
    // Risk is still measured from the first stop.
    expect(editTrade(t, { stop: "103" }, now).firstStop).toBe("95");
  });
  it("a moved stop never looks at prices from before it existed", async () => {
    const { source } = market([[T0, 100], [T0 + 10 * MIN, 97], [T0 + 20 * MIN, 104]]);
    const at = T0 + 30 * MIN;
    const t = editTrade(await followTrade(place({ stop: "95" }), at, source), { stop: "98" }, { market: "104", at });
    expect((await followTrade(t, T0 + HOUR, source)).status).toBe("open");
  });
  it("moves a waiting order, and refuses to move the price of a running one", () => {
    const wait = place({ type: "limit", price: "95", stop: "90" });
    expect(editTrade(wait, { price: "96" }, now)).toMatchObject({ status: "pending", price: "96" });
    expect(problem(() => editTrade(wait, { price: "89" }, now))).toBe("stop-side");
    expect(problem(() => editTrade(place(), { price: "96" }, now))).toBe("not-waiting");
  });
});

describe("the account", () => {
  it("adds up from the trades alone", () => {
    const win = { ...closeTrade(place(), 100, { market: "110", at: T0 + MIN }, "a"), id: "1" };
    const loss = { ...closeTrade(place(), 100, { market: "95", at: T0 + 2 * MIN }, "b"), id: "2" };
    const open = { ...place({ leverage: 5 }), id: "3" };
    const wait = { ...place({ type: "limit", price: "95", margin: "2000" }), id: "4" };
    const a = accountOf([win, loss, open, wait], new Date(T0).toISOString());
    expect(dec(a.balance)).toBe(dec("10000") + dec(win.realised) + dec(loss.realised) + dec(open.realised));
    expect(dec(a.available)).toBe(dec(a.balance) - dec(open.margin) - reserveFor("2000", 1));
    expect(a.curve.at(-1)!.balance).toBe(a.balance);
    expect(a.stats).toMatchObject({ closed: 2, wins: 1, losses: 1, best: win.realised, worst: loss.realised });
    expect(a.active.map((t) => t.id).sort()).toEqual(["3", "4"]);
  });
  it("keeps the deepest fall when the curve is shortened", () => {
    const points = Array.from({ length: 5000 }, (_, i) => ({ at: String(i), balance: i === 2777 ? "1" : "100" }));
    const short = thin(points);
    expect(short.length).toBeLessThanOrEqual(400);
    expect(short.some((p) => p.balance === "1")).toBe(true);
  });
});
