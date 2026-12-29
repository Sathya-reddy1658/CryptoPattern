import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as replayRoute } from "@/app/api/paper/replay/route";
import { getDb } from "@/db/client";
import { entitlements, rateLimits, users } from "@/db/schema";
import type { PaperOrderInput, ReplayCandle, ReplayResponse } from "@/lib/contracts";
import { larger, openDay, type DayProgress } from "@/lib/paper/day";
import { endPro, grantPro } from "@/server/billing/entitlements";
import { clearReplayDays } from "@/server/paper/replay";
import { FakeMarket } from "./market";
import { captureEmails, createTestDatabase, get, signIn } from "./setup";

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];

describe("market replay on the server", () => {
  createTestDatabase();
  const market = new FakeMarket();
  let pro: string;
  let free: string;
  const day = "2026-03-04";
  const from = Date.parse(`${day}T00:00:00Z`);
  const ask = (cookie?: string, query = `symbol=BTCUSDT&day=${day}`) => replayRoute(get(`/api/paper/replay?${query}`, cookie));

  beforeAll(async () => {
    const emails = captureEmails();
    pro = await signIn(emails, "pro@example.com");
    free = await signIn(emails, "free@example.com");
    await grantPro("test", "pro@example.com", null);
  });
  beforeEach(async () => {
    clearReplayDays();
    Object.assign(market, { down: false, outages: [], calls: 0, prices: { BTCUSDT: [[0, 100], [from + HOUR, 110]] } });
    market.install();
    await getDb().delete(rateLimits);
  });

  it("gives nothing to visitors and people without PRO", async () => {
    const visitor = await ask();
    expect([visitor.status, (await visitor.json()).error.code]).toEqual([401, "UNAUTHENTICATED"]);
    const member = await ask(free);
    const body = await member.json();
    expect([member.status, body.error.code, body.candles]).toEqual([403, "PRO_REQUIRED", undefined]);
    expect(market.calls).toBe(0);
  });

  it("gives PRO the days before, and nothing of the day itself until asked", async () => {
    const response = await ask(pro);
    expect(response.status).toBe(200);
    const body = (await response.json()) as ReplayResponse;
    expect([body.from, body.to]).toEqual([from, from + DAY]);
    expect(body.until).toBe(from);
    expect(body.candles).toHaveLength(2 * 1440);
    expect(body.candles[0][0]).toBe(from - 2 * DAY);
    expect(body.candles.at(-1)![0]).toBe(from - MINUTE);
    const part = async (more: string) => (await (await ask(pro, `symbol=BTCUSDT&day=${day}${more}`)).json()) as ReplayResponse;
    const next = await part(`&after=${from}&until=${from + 5 * MINUTE}`);
    expect(next.candles.map(([at]) => at)).toEqual([0, 1, 2, 3, 4].map((i) => from + i * MINUTE));
    const back = await part(`&until=${from + HOUR}`);
    expect([back.candles.length, back.candles.at(-1)![0]]).toEqual([2 * 1440 + 60, from + HOUR - MINUTE]);
    const last = await part(`&after=${from}&until=${from + 9 * DAY}`);
    expect([last.until, last.candles.length]).toEqual([from + DAY, 1440]);
    expect((await ask(pro, `symbol=BTCUSDT&day=${day}&until=soon`)).status).toBe(400);
    const { calls } = market;
    await ask(pro);
    // The exchange is asked once for the whole day.
    expect([calls, market.calls]).toEqual([5, 5]);
  });

  it("stops the moment PRO ends", async () => {
    const [user] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, "pro@example.com"));
    await endPro("test", user.id);
    expect((await ask(pro)).status).toBe(403);
    await getDb().delete(entitlements);
    await grantPro("test", "pro@example.com", null);
  });

  it("refuses days that are not over, days before the coin existed, and nonsense", async () => {
    const today = new Date().toISOString().slice(0, 10);
    expect((await ask(pro, `symbol=BTCUSDT&day=${today}`)).status).toBe(400);
    expect((await ask(pro, "symbol=BTCUSDT&day=2012-01-01")).status).toBe(404);
    expect((await ask(pro, "symbol=BTCUSDT&day=2026-02-30")).status).toBe(400);
    expect((await ask(pro, `symbol=NOPE&day=${day}`)).status).toBe(400);
    expect(market.calls).toBe(0);
  });

  it("says so when the exchange is down or has no candles, and works again afterwards", async () => {
    market.down = true;
    expect((await ask(pro)).status).toBe(502);
    market.down = false;
    market.outages = [[from, from + DAY]];
    expect((await ask(pro)).status).toBe(404);
    market.outages = [];
    expect((await ask(pro)).status).toBe(200);
  });
});

describe("a day, candle by candle", () => {
  const from = Date.parse("2026-03-04T00:00:00Z");
  const flat = (at: number, price = 100): ReplayCandle => [at, price, price, price, price, 1];
  /** The price is 100 all day, except in the minutes given. */
  const make = (special: Record<number, [number, number, number, number]> = {}): ReplayResponse => ({
    symbol: "BTCUSDT", day: "2026-03-04", from, to: from + DAY, until: from + DAY,
    candles: Array.from({ length: 1500 }, (_, i) => {
      const minute = i - 60;
      const s = special[minute];
      return s ? [from + minute * MINUTE, ...s, 1] : flat(from + minute * MINUTE);
    }),
  });
  const order = (o: Partial<PaperOrderInput> = {}): PaperOrderInput => ({
    symbol: "BTCUSDT", side: "long", type: "market", price: null, margin: "1000", leverage: 1, stop: null, targets: [], trail: false, signalId: null, setup: null, ...o,
  });

  /** Plays a day the way the browser does: each candle is handed over when it is time. */
  const start = (day: ReplayResponse, saved?: DayProgress) => {
    const until = saved?.at ?? day.from;
    const d = openDay({ ...day, until, candles: day.candles.filter(([at]) => at < until) }, saved);
    const next = (step: number) => {
      const [a, z] = [d.progress().at, d.end(step)];
      d.add(day.candles.filter(([at]) => at >= a && at < z), z);
    };
    return { ...d, next };
  };

  it("shows only the past, and one more candle at a time", () => {
    const d = start(make());
    expect(d.shown().at(-1)!.openTime).toBe(from - MINUTE);
    d.next(5 * MINUTE);
    expect(d.shown().at(-1)!.openTime).toBe(from + 4 * MINUTE);
    d.next(MINUTE);
    // A larger candle ends at its own border, not five minutes later.
    d.next(5 * MINUTE);
    expect(d.progress().at).toBe(from + 10 * MINUTE);
  });

  it("fills at the shown price, then stop and target like the live engine", async () => {
    const d = start(make({ 3: [100, 111, 100, 105], 7: [100, 100, 89, 95] }));
    await d.client.open("a", order({ stop: "90", targets: [{ price: "110", share: 50 }, { price: "130", share: 50 }] }));
    expect(d.view().account.active[0].entry).toBe("100.02");
    d.next(5 * MINUTE);
    expect(d.view().account.active[0].fills.map((f) => f.kind)).toEqual(["entry", "target"]);
    d.next(5 * MINUTE);
    const [t] = d.view().account.recent;
    expect(t.fills.map((f) => [f.kind, f.price])).toEqual([["entry", "100.02"], ["target", "110"], ["stop", "89.982"]]);
    expect(Number(d.view().account.balance)).toBeCloseTo(10_000 + Number(t.realised), 8);
  });

  it("never fills from a candle that was already on the chart", async () => {
    const d = start(make({ 2: [100, 100, 80, 100] }));
    d.next(5 * MINUTE);
    await d.client.open("a", order({ stop: "90" }));
    d.next(5 * MINUTE);
    expect(d.view().account.active).toHaveLength(1);
  });

  it("counts the stop when one minute touches both", async () => {
    const d = start(make({ 2: [100, 120, 80, 100] }));
    await d.client.open("a", order({ stop: "90", targets: [{ price: "110", share: 100 }] }));
    d.next(5 * MINUTE);
    expect(d.view().account.recent[0].fills.at(-1)).toMatchObject({ kind: "stop", unclear: true });
  });

  it("gives the same result whatever candle size is used", async () => {
    const special: Record<number, [number, number, number, number]> = { 20: [100, 100, 94, 96], 90: [96, 112, 96, 100], 200: [100, 100, 85, 90] };
    const play = async (step: number) => {
      const d = start(make(special));
      await d.client.open("a", order({ type: "limit", price: "95", stop: "88", targets: [{ price: "110", share: 50 }, { price: "150", share: 50 }] }));
      while (!d.over()) d.next(step);
      const { balance, recent } = d.view().account;
      return { balance, fills: recent[0].fills };
    };
    const byMinute = await play(MINUTE);
    expect(byMinute.fills).toHaveLength(3);
    expect(await play(HOUR)).toEqual(byMinute);
    expect(await play(15 * MINUTE)).toEqual(byMinute);
  });

  it("closes everything when the day ends, and nothing can be opened after", async () => {
    const d = start(make());
    await d.client.open("a", order());
    await d.client.open("b", order({ type: "limit", price: "50" }));
    for (let i = 0; i < 24; i++) d.next(HOUR);
    expect(d.over()).toBe(true);
    expect(d.view().account.active).toEqual([]);
    expect(d.view().account.recent.map((t) => t.status).sort()).toEqual(["cancelled", "closed"]);
    await expect(d.client.open("c", order())).rejects.toMatchObject({ problem: "day-over" });
    const { at } = d.progress();
    d.next(HOUR);
    expect(d.progress().at).toBe(at);
  });

  it("refuses what the live engine refuses, and opens a double tap once", async () => {
    const d = start(make());
    await expect(d.client.open("a", order({ stop: "110" }))).rejects.toMatchObject({ problem: "stop-side" });
    await expect(d.client.open("a", order({ margin: "20000" }))).rejects.toMatchObject({ problem: "balance" });
    await d.client.open("a", order());
    await d.client.open("a", order());
    expect(d.view().account.active).toHaveLength(1);
  });

  it("goes on where it was after a reload, but not in another day", async () => {
    const d = start(make());
    d.next(HOUR);
    await d.client.open("a", order());
    const saved = JSON.parse(JSON.stringify(d.progress()));
    const again = start(make(), saved);
    expect(again.shown()).toHaveLength(d.shown().length);
    expect(again.view()).toEqual(d.view());
    expect(start({ ...make(), symbol: "ETHUSDT" }, saved).view().account.active).toEqual([]);
  });

  it("puts minutes together into larger candles", () => {
    const list = make({ 0: [100, 105, 99, 101], 4: [101, 102, 90, 97] }).candles.slice(60, 66).map(([openTime, open, high, low, close, volume]) => ({ openTime, open, high, low, close, volume }));
    expect(larger(list, 5 * MINUTE)).toEqual([
      { openTime: from, open: 100, high: 105, low: 90, close: 97, volume: 5 },
      { openTime: from + 5 * MINUTE, open: 100, high: 100, low: 100, close: 100, volume: 1 },
    ]);
  });
});
