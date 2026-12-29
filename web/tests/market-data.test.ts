import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as candlesRoute } from "@/app/api/market/candles/route";
import { GET as tickersRoute } from "@/app/api/market/tickers/route";
import { getDb } from "@/db/client";
import { jobClaims } from "@/db/schema";
import type { TickersResponse } from "@/lib/contracts";
import { getCandles, INTERVAL_MS } from "@/server/market/candles";
import { getTickers } from "@/server/market/tickers";
import { FakeMarket } from "./market";
import { createTestDatabase, get } from "./setup";

createTestDatabase();
const market = new FakeMarket();
market.now = () => Infinity;
for (const symbol of ["BTCUSDT", "ETHUSDT", "XRPUSDT"]) market.prices[symbol] = [[0, 100]];
beforeEach(() => {
  market.down = false;
  market.install();
});

describe("candles", () => {
  const day = INTERVAL_MS["1d"];
  const from = Date.UTC(2021, 0, 1);
  const query = (extra: object) =>
    `/api/market/candles?${new URLSearchParams({ symbol: "BTCUSDT", interval: "1d", from: String(from), to: String(from + 10 * day), ...extra })}`;

  it("fetches once, then serves from the database", async () => {
    const first = await (await candlesRoute(get(query({})))).json();
    expect(first.candles).toHaveLength(10);
    expect(first.candles[0].openTime).toBe(from);
    const { calls } = market;
    expect(calls).toBeGreaterThan(0);
    expect(await (await candlesRoute(get(query({})))).json()).toEqual(first);
    expect(market.calls).toBe(calls);
  });

  it("never returns the candle still forming, and picks up new ones once closed", async () => {
    const noon = Date.UTC(2026, 5, 10, 12);
    const read = (now: number) => getCandles("ETHUSDT", "1d", noon - 5 * day, noon + 5 * day, now);
    expect((await read(noon)).at(-1)!.openTime).toBe(Date.UTC(2026, 5, 9));
    const { calls } = market;
    await read(noon + 3_600_000);
    expect(market.calls).toBe(calls);
    expect((await read(noon + day)).at(-1)!.openTime).toBe(Date.UTC(2026, 5, 10));
  });

  it("refuses unknown coins, bad times and very long ranges", async () => {
    for (const bad of [{ symbol: "RELIANCE" }, { interval: "1m" }, { from: "x" }, { to: "1" }, { from: "0" }])
      expect((await candlesRoute(get(query(bad)))).status).toBe(400);
  });

  it("answers 502 without details when the exchange is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    market.down = true;
    const response = await candlesRoute(get(query({ symbol: "XRPUSDT" })));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("503");
  });
});

describe("tickers", () => {
  const read = async () => (await (await tickersRoute(get("/api/market/tickers"))).json()) as TickersResponse;
  const letRefresh = () => getDb().update(jobClaims).set({ claimedAt: new Date(0) });

  it("is empty and marked old when the exchange has never answered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    market.down = true;
    expect(await read()).toEqual({ tickers: [], updatedAt: null, stale: true });
    await letRefresh();
  });

  it("asks the exchange once, however many people ask", async () => {
    market.prices.BTCUSDT = [[0, 12]];
    market.calls = 0;
    await read();
    const answers = await Promise.all(Array.from({ length: 20 }, read));
    expect(market.calls).toBe(1);
    for (const a of answers) {
      expect(a.stale).toBe(false);
      expect(a.tickers).toHaveLength(12);
      expect(a.tickers[0]).toEqual({ symbol: "BTCUSDT", coin: "BTC", price: 12, change24h: 0.5 });
    }
  });

  it("keeps the last prices, marked as old, when the exchange stops answering", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const before = await read();
    market.down = true;
    await letRefresh();
    const after = await getTickers(() => Date.now() + 61_000);
    expect(after).toEqual({ ...before, stale: true });
  });
});
