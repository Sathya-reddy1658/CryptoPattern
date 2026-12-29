import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Candle, FullSignal, PaperOrderInput } from "@/lib/contracts";
import { forget, guestClient as guest, guestTrades } from "@/lib/paper/client";
import { bollinger, ema, rsi, swing } from "@/lib/paper/indicators";
import { draftFromLink, paperLink, readPaperLink } from "@/lib/paper/link";
import { draftFromSignal, orderOf, planOf, suggest, type Draft } from "@/lib/paper/plan";
import { importInput, orderInput } from "@/server/paper/input";
import { FakeMarket } from "./market";

const [MINUTE, HOUR] = [60_000, 3_600_000];
const START = Date.UTC(2027, 0, 4, 12, 0, 10);
const market = new FakeMarket();
let box: Map<string, string>;
let skew = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  forget();
  skew = 0;
  box = new Map();
  vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) });
  market.down = false;
  market.outages = [];
  market.prices = { BTCUSDT: [[0, 100]], ETHUSDT: [[0, 10]] };
  market.now = () => Date.now() - skew;
  vi.stubGlobal("fetch", async (url: string) =>
    String(url).endsWith("/api/v3/time") && !market.down ? Response.json({ serverTime: market.now() }) : market.answer(url));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const order = (o: Partial<PaperOrderInput> = {}): PaperOrderInput => ({
  symbol: "BTCUSDT", side: "long", type: "market", price: null, margin: "1000", leverage: 1, stop: null, targets: [], trail: false, signalId: null, setup: null, ...o,
});
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const move = (price: number, after = 0) => market.prices.BTCUSDT.push([market.now() + after, price]);
const failsWith = (p: Promise<unknown>, problem: string) => expect(p).rejects.toMatchObject({ problem });

describe("a guest account", () => {
  it("opens, catches up after days away, and stays after a reload", async () => {
    const id = randomUUID();
    const first = await guest.open(id, order({ stop: "90", targets: [{ price: "110", share: 100 }] }));
    expect(first.account.active[0]).toMatchObject({ entry: "100.02", status: "open" });
    move(111, 50 * HOUR);
    later(80 * HOUR);
    forget();
    const { account } = await guest.read();
    expect(account.recent[0]).toMatchObject({ id, status: "closed" });
    expect(account.recent[0].fills.map((f) => f.kind)).toEqual(["entry", "target"]);
    expect(JSON.parse(box.get("cp.paper")!).trades).toHaveLength(1);
  });
  it("two tabs at once open one trade for a double tap and never spend money twice", async () => {
    const id = randomUUID();
    await Promise.all([guest.open(id, order()), guest.open(id, order()), guest.open(id, order())]);
    expect((await guest.read()).account.active).toHaveLength(1);
    const both = await Promise.allSettled([guest.open(randomUUID(), order({ margin: "6000" })), guest.open(randomUUID(), order({ margin: "6000" }))]);
    expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((both.find((r) => r.status === "rejected") as PromiseRejectedResult).reason.problem).toBe("balance");
  });
  it("keeps a stop that was hit before a late tap", async () => {
    const id = randomUUID();
    await guest.open(id, order({ stop: "95" }));
    move(94, MINUTE);
    move(120, 2 * MINUTE);
    later(5 * MINUTE);
    await failsWith(guest.close(id, 100, randomUUID()), "not-open");
    expect((await guest.read()).account.recent[0].fills.at(-1)!.kind).toBe("stop");
  });
  it("closes part once per tap, edits, cancels, closes all and resets", async () => {
    const [a, b, action] = [randomUUID(), randomUUID(), randomUUID()];
    await guest.open(a, order());
    await guest.open(b, order({ type: "limit", price: "90" }));
    later(MINUTE);
    await guest.close(a, 50, action);
    await guest.close(a, 50, action);
    expect((await guest.edit(a, { stop: "80" })).account.active.find((t) => t.id === a)).toMatchObject({ stop: "80", fills: [{}, {}] });
    expect((await guest.edit(b, { price: "91" })).account.active.find((t) => t.id === b)!.price).toBe("91");
    const done = await guest.closeAll(randomUUID());
    expect(done.account.active).toEqual([]);
    expect(done.account.available).toBe(done.account.balance);
    expect((await guest.reset()).account).toMatchObject({ balance: "10000", recent: [] });
  });
  it("changes nothing when the exchange is down", async () => {
    await guest.open(randomUUID(), order({ stop: "95" }));
    move(90, MINUTE);
    later(HOUR);
    market.down = true;
    expect(await guest.read()).toMatchObject({ upToDate: false, account: { active: [{ status: "open" }] } });
    await failsWith(guest.open(randomUUID(), order()), "MARKET_DATA_UNAVAILABLE");
    market.down = false;
    expect((await guest.read()).account.recent[0].status).toBe("closed");
  });
  it("uses the exchange's time on a phone whose clock is ahead", async () => {
    skew = 10 * MINUTE;
    const id = randomUUID();
    const opened = await guest.open(id, order({ stop: "95" }));
    expect(Date.parse(opened.account.active[0].openedAt!)).toBe(START - skew);
    move(94, MINUTE);
    later(3 * MINUTE);
    expect((await guest.read()).account.recent[0].status).toBe("closed");
  });
  it("still works when the browser blocks storage", async () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    await guest.open(randomUUID(), order());
    expect((await guest.read()).account.active).toHaveLength(1);
  });
  it("prepares an import the server accepts, small enough to send", async () => {
    for (let i = 0; i < 29; i++) await guest.open(randomUUID(), order({ margin: "20", stop: "90", targets: [{ price: "110", share: 50 }, { price: "120", share: 50 }] }));
    const trades = guestTrades();
    expect(trades).toHaveLength(29);
    expect(importInput.safeParse({ trades }).success).toBe(true);
    const many = Array.from({ length: 90 }, (_, i) => ({ ...trades[0], id: randomUUID(), at: START + i }));
    const fit = guestTrades({ trades: [], log: many });
    expect(JSON.stringify({ trades: fit }).length).toBeLessThan(32 * 1024);
    expect(fit.length).toBeGreaterThan(40);
    expect(fit.at(-1)!.at).toBe(START + 89);
  });
});

describe("planning a trade", () => {
  const money = { balance: "10000", available: "10000" };
  const draft = (o: Partial<Draft> = {}): Draft => ({
    symbol: "BTCUSDT", side: "long", type: "limit", price: "100", sizing: "usdt", amount: "500", leverage: 4, stop: "95", targets: ["110"], trail: true, signalId: null, setup: null, ...o,
  });
  it("shows size, risk and reward of a worked example", () => {
    const p = planOf(draft(), 101, money);
    expect(p).toMatchObject({ entry: 100, margin: "500", value: 2000, qty: 20, problem: null });
    // Down 5% on 2000 is 100. Fees: 0.02% in, 0.05% out on 95. The stop sells 0.02% lower, 94.98.
    expect(p.risk).toBeCloseTo(100 + 0.4 + 0.4 + 0.95, 1);
    // Up 10% is 200, minus 0.4 in and 0.44 out.
    expect(p.reward).toBeCloseTo(199.16, 2);
    expect(p.liquidation).toBe(75.5);
  });
  it("sizes the trade so the stop costs only the chosen share", () => {
    for (const side of ["long", "short"] as const) {
      const p = planOf(draft({ side, sizing: "risk", amount: "1", stop: side === "long" ? "98" : "102", targets: [] , type: "market" }), 100, money);
      expect(p.problem).toBeNull();
      expect(p.riskShare).toBeCloseTo(0.01, 4);
    }
    expect(planOf(draft({ sizing: "risk", amount: "1", stop: "" }), 101, money).problem).toBe("risk-needs-stop");
  });
  it("matches what the engine then really loses at the stop", async () => {
    const d = draft({ type: "market", price: "", sizing: "risk", amount: "2", stop: "97", targets: [] });
    const p = planOf(d, 100, money);
    expect(orderInput.safeParse(orderOf(d, p)).success).toBe(true);
    await guest.open(randomUUID(), orderOf(d, p));
    move(97, MINUTE);
    later(5 * MINUTE);
    const [t] = (await guest.read()).account.recent;
    expect(-Number(t.realised)).toBeCloseTo(p.risk!, 0);
    expect(-Number(t.realised)).toBeLessThanOrEqual(200.5);
  });
  it("says when the size had to be smaller", () => {
    const p = planOf(draft({ sizing: "risk", amount: "5", leverage: 1, stop: "99.9" }), 101, money);
    expect(p).toMatchObject({ capped: true, problem: null });
    expect(p.riskShare).toBeLessThan(0.05);
  });
  it("names what is wrong", () => {
    const problem = (o: Partial<Draft>, now: number | null = 101) => planOf(draft(o), now, money).problem;
    expect(problem({}, null)).toBe("no-price");
    expect(problem({ price: "" })).toBe("price-missing");
    expect(problem({ price: "abc" })).toBe("bad-number");
    expect(problem({ amount: "" })).toBe("amount-missing");
    expect(problem({ amount: "20000" })).toBe("balance");
    expect(problem({ amount: "1" })).toBe("too-small");
    expect(problem({ stop: "101" })).toBe("stop-side");
    expect(problem({ stop: "70" })).toBe("stop-behind-liquidation");
    expect(problem({ targets: ["99"] })).toBe("target-side");
    expect(problem({ type: "stop", price: "100" })).toBe("stop-order-side");
  });
  it("suggests a stop and targets that are always allowed", () => {
    for (const side of ["long", "short"] as const)
      for (const leverage of [1, 5, 20])
        for (const height of [0.01, 2, 60]) {
          let d = draft({ side, leverage, type: "market", price: "", stop: "", targets: [] });
          d = { ...d, stop: suggest(d, "stop", 100, height) };
          for (let i = 0; i < 3; i++) d = { ...d, targets: [...d.targets, suggest(d, "target", 100, height)] };
          expect(planOf(d, 100, money).problem, `${side} ${leverage} ${height} ${JSON.stringify(d)}`).toBeNull();
        }
  });
  it("turns a signal into an order", () => {
    const s = { id: randomUUID(), symbol: "BTCUSDT", direction: "short", entry: "100", stop: "104", currentStop: "104", targets: ["95", "90", "85"], pattern: "bear-flag", locked: false } as unknown as FullSignal;
    const d = draftFromSignal(s, 98, draft({ leverage: 20 }));
    expect(d).toMatchObject({ side: "short", type: "limit", sizing: "risk", stop: "104", signalId: s.id, setup: "bear-flag" });
    expect(planOf(d, 98, money).problem).toBeNull();
    expect(orderOf(d, planOf(d, 98, money)).targets.map((t) => t.share)).toEqual([50, 25, 25]);
    expect(draftFromSignal(s, 103, draft()).type).toBe("stop");
    expect(draftFromSignal(s, 100.01, draft()).type).toBe("market");
  });
});

it("indicators match values worked out by hand", () => {
  expect(ema([1, 2, 3, 4, 5], 3)).toEqual([NaN, NaN, 2, 3, 4]);
  const b = bollinger([2, 4, 4, 4, 5, 5, 7, 9], 8);
  expect([b.middle[7], b.upper[7], b.lower[7]]).toEqual([5, 9, 1]);
  expect(rsi([1, 2, 3, 4], 3)[3]).toBe(100);
  expect(rsi([10, 11, 10, 11, 10], 4)[4]).toBe(50);
  expect(swing([{ high: 3, low: 1 }, { high: 5, low: 1 }, { high: 2, low: 1 }] as Candle[])).toBe(6);
});

describe("a link that fills in an order", () => {
  const read = (address: string) => readPaperLink(new URL(address, "http://x").searchParams);
  it("comes back as it was sent, in both languages", () => {
    const sent = { symbol: "BTCUSDT", side: "short" as const, price: "48000.5", stop: "49000", targets: ["47000", "46000"], signalId: null };
    const address = paperLink("hinglish", sent);
    expect(address).toMatch(/^\/hinglish\/paper-trading\?symbol=BTCUSDT&side=short/);
    expect({ symbol: "BTCUSDT", ...read(address) }).toEqual(sent);
  });
  it("leaves out anything that is not a plain price", () => {
    expect(read("/?side=long&price=1e9&stop=-5&targets=0_abc_12.5_<b>_13_14_15")).toEqual({ side: "long", price: null, stop: null, targets: ["12.5", "13", "14"], signalId: null });
    expect(read("/?price=5")).toBeNull();
    expect(read("/?side=up")).toBeNull();
  });
  it("picks the order that waits for that price", () => {
    const at = (side: "long" | "short", price: string | null) => draftFromLink({ side, price, stop: null, targets: [], signalId: null }, 100, {} as Draft).type;
    expect([at("long", "95"), at("long", "105"), at("short", "95"), at("short", "105"), at("long", null)]).toEqual(["limit", "stop", "stop", "limit", "market"]);
  });
});
