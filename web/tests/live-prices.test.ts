import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Candle } from "@/lib/contracts";
import { createLiveClient, type LiveClient } from "@/lib/live-prices/client";
import { binance, bybit } from "@/lib/live-prices/feeds";
import { createSeries, merge } from "@/lib/live-prices/series";
import type { Feed } from "@/lib/live-prices/types";
import { SITE_CSP, adminCsp } from "@/server/security-headers";

/** A socket the test drives by hand. */
class Line {
  static all: Line[] = [];
  static get last() { return Line.all[Line.all.length - 1]; }
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) { Line.all.push(this); }
  send(m: string) { this.sent.push(m); }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
  say(data: unknown) { this.onmessage?.({ data: JSON.stringify(data) }); }
  break() { this.readyState = 3; this.onclose?.(); }
}
const Socket = Line as unknown as typeof WebSocket;
const ticker = (price = 100) => ({ data: { e: "24hrMiniTicker", E: Date.now(), s: "BTCUSDT", c: String(price), o: "80" } });
const trade = (price: number, at = Date.now()) => ({ data: { e: "aggTrade", s: "BTCUSDT", p: String(price), T: at } });
const bybitTicker = () => ({ topic: "tickers.BTCUSDT", ts: Date.now(), data: { symbol: "BTCUSDT", lastPrice: "101", price24hPcnt: "0.01" } });

let client: LiveClient;
beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2027, 0, 4, 12, 0, 30) });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  Line.all = [];
  client = createLiveClient([binance, bybit], { Socket });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const goLive = () => { Line.last.open(); Line.last.say(ticker()); };

describe("the shared connection", () => {
  it("is one, however many ask, and follows only what is asked for", async () => {
    const stop = client.watch("ticker:ETHUSDT", () => {});
    client.watch("ticker:ETHUSDT", () => {});
    client.watch("trade:SOLUSDT", () => {});
    expect(Line.all).toHaveLength(1);
    expect(client.state().status).toBe("connecting");
    goLive();
    expect(client.state()).toMatchObject({ status: "live", backup: false });
    expect(JSON.parse(Line.last.sent[0]).params.sort()).toEqual(["btcusdt@miniTicker", "ethusdt@miniTicker", "solusdt@aggTrade"]);
    client.watch("trade:XRPUSDT", () => {})();
    stop();
    await wait(100);
    expect(Line.last.sent).toHaveLength(1);
  });
  it("closes when nobody needs prices", async () => {
    const stop = client.watch("ticker:BTCUSDT", () => {});
    goLive();
    stop();
    await wait(2_100);
    expect(Line.last.readyState).toBe(3);
    expect(client.state().status).toBe("off");
    await wait(60_000);
    expect(Line.all).toHaveLength(1);
  });
  it("connects again after a break, and says so meanwhile", async () => {
    const back = vi.fn();
    client.onReturn(back);
    client.watch("ticker:BTCUSDT", () => {});
    goLive();
    Line.last.break();
    expect(client.state().status).toBe("reconnecting");
    await wait(1_500);
    expect(Line.all).toHaveLength(2);
    expect(client.state().status).toBe("reconnecting");
    goLive();
    expect(client.state().status).toBe("live");
    expect(back).toHaveBeenCalledTimes(2);
  });
  it("notices a line that is open but silent", async () => {
    client.watch("ticker:BTCUSDT", () => {});
    goLive();
    await wait(9_100);
    expect(client.state().status).toBe("reconnecting");
  });
  it("tries the second address, then the backup exchange, then goes back", async () => {
    client.watch("ticker:BTCUSDT", () => {});
    goLive();
    const until = async (host: string) => {
      for (let i = 0; i < 40 && !Line.last.url.includes(host); i++) {
        if (Line.last.readyState !== 3) Line.last.break();
        await wait(1_000);
      }
      expect(Line.last.url).toContain(host);
    };
    await until("stream.binance.com");
    await until("bybit");
    Line.last.open();
    expect(JSON.parse(Line.last.sent[0])).toEqual({ op: "subscribe", args: ["tickers.BTCUSDT"] });
    Line.last.say(bybitTicker());
    expect(client.state()).toMatchObject({ status: "live", backup: true, feed: { id: "bybit" } });
    const backup = Line.last;
    for (let i = 0; i < 50 && Line.last === backup; i++) { await wait(1_000); backup.say(bybitTicker()); }
    expect(Line.last.url).toContain("data-stream.binance.vision");
    // The backup stays in use until the first choice has really sent a price.
    expect(client.state().backup).toBe(true);
    goLive();
    expect(backup.readyState).toBe(3);
    goLive();
    expect(client.state()).toMatchObject({ status: "live", backup: false, feed: { id: "binance" } });
  });
  it("moves over at once when the exchange announces a restart", async () => {
    client.watch("ticker:BTCUSDT", () => {});
    goLive();
    Line.last.say({ data: { e: "serverShutdown" } });
    await wait(200);
    expect(Line.all).toHaveLength(2);
    expect(Line.last.url).toBe(Line.all[0].url);
  });
  it("survives nonsense and does nothing when switched off", () => {
    client.watch("ticker:BTCUSDT", () => {});
    Line.last.open();
    Line.last.onmessage?.({ data: "<html>" });
    expect(client.state().status).toBe("connecting");
    const off = createLiveClient([], { Socket });
    off.watch("ticker:BTCUSDT", () => {});
    expect(off.state().status).toBe("off");
    expect(Line.all).toHaveLength(1);
  });
});

describe("live candles", () => {
  const MIN = 60_000;
  const T = Date.UTC(2027, 0, 4, 12, 0);
  const bar = (openTime: number, close = 100): Candle => ({ openTime, open: 100, high: Math.max(100, close), low: Math.min(100, close), close, volume: 5 });
  let calls: { feed: string; from?: number; before?: number }[];
  const stub = (feed: Feed, answer: (o: { from?: number; before?: number }) => Candle[] | Promise<Candle[]>) =>
    vi.spyOn(feed, "history").mockImplementation(async (_s, _i, o = {}) => { calls.push({ feed: feed.id, ...o }); return answer(o); });
  beforeEach(() => { calls = []; });

  it("moves the last candle with each trade and starts the next one on time", async () => {
    stub(binance, () => [bar(T - MIN), bar(T)]);
    const s = createSeries(client, "BTCUSDT", "1m", () => {});
    goLive();
    await wait(0);
    Line.last.say(trade(104));
    Line.last.say(trade(97));
    expect(s.state().candles.at(-1)).toMatchObject({ openTime: T, high: 104, low: 97, close: 97, volume: 5 });
    Line.last.say(trade(98, T + MIN + 5));
    expect(s.state().candles.at(-1)).toEqual({ openTime: T + MIN, open: 98, high: 98, low: 98, close: 98, volume: 0 });
    Line.last.say(trade(500, T - 1));
    expect(Math.max(...s.state().candles.map((c) => c.high))).toBe(104);
    s.stop();
  });
  it("fetches what was missed, from the last unfinished candle", async () => {
    stub(binance, ({ from }) => (from ? [bar(T - MIN), bar(T, 120), bar(T + MIN, 130)] : [bar(T - 2 * MIN), bar(T - MIN), bar(T)]));
    const s = createSeries(client, "BTCUSDT", "1m", () => {});
    goLive();
    await wait(0);
    Line.last.break();
    await wait(1_500);
    goLive();
    await wait(0);
    expect(calls).toEqual([{ feed: "binance", from: undefined }, { feed: "binance", from: T - MIN }]);
    expect(s.state().candles.map((c) => c.close)).toEqual([100, 100, 120, 130]);
    s.stop();
  });
  it("starts over instead of leaving a hole after a very long break", async () => {
    let n = 0;
    stub(binance, ({ from }) => (++n === 1 ? [bar(T - MIN), bar(T)] : from ? Array.from({ length: 500 }, (_, i) => bar(T + i * MIN)) : [bar(T + 900 * MIN)]));
    const s = createSeries(client, "BTCUSDT", "1m", () => {});
    goLive();
    await wait(0);
    Line.last.break();
    await wait(1_500);
    goLive();
    await wait(0);
    expect(s.state().candles.map((c) => c.openTime)).toEqual([T + 900 * MIN]);
    s.stop();
  });
  it("never joins two exchanges in one chart", async () => {
    stub(binance, () => [bar(T - MIN, 90), bar(T, 90)]);
    stub(bybit, () => [bar(T - MIN, 111), bar(T, 111)]);
    const s = createSeries(client, "BTCUSDT", "1m", () => {});
    goLive();
    await wait(0);
    for (let i = 0; i < 40 && !Line.last.url.includes("bybit"); i++) { if (Line.last.readyState !== 3) Line.last.break(); await wait(1_000); }
    Line.last.open();
    Line.last.say(bybitTicker());
    expect(s.state()).toMatchObject({ candles: [], loading: true, feed: { id: "bybit" } });
    await wait(0);
    expect(s.state().candles.map((c) => c.close)).toEqual([111, 111]);
    s.stop();
  });
  it("tries again when history does not load", async () => {
    let n = 0;
    stub(binance, () => { if (++n === 1) throw new Error("down"); return [bar(T)]; });
    const s = createSeries(client, "BTCUSDT", "1m", () => {});
    goLive();
    await wait(0);
    expect(s.state()).toMatchObject({ failed: true, candles: [] });
    Line.last.say(ticker());
    await wait(4_100);
    expect(s.state()).toMatchObject({ failed: false, loading: false });
    expect(s.state().candles).toHaveLength(1);
    s.stop();
  });
  it("merges without doubles", () => {
    expect(merge([bar(1), bar(2), bar(3)], [bar(2, 7), bar(4)]).map((c) => [c.openTime, c.close])).toEqual([[1, 100], [2, 7], [4, 100]]);
    expect(merge([bar(3)], [bar(1), bar(2)])).toHaveLength(3);
  });
});

it("opens only the exact price addresses, and none for the admin pages", () => {
  expect(SITE_CSP).toContain("connect-src 'self' wss://data-stream.binance.vision wss://stream.binance.com https://data-api.binance.vision wss://stream.bybit.com https://api.bybit.com;");
  expect(adminCsp("/admin/signals/new")).toMatch(/connect-src 'self'(;|$)/);
});
