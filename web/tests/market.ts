import { vi } from "vitest";
import type { Candle } from "@/lib/contracts";

const STEP: Record<string, number> = { "1s": 1e3, "1m": 6e4, "15m": 9e5, "1h": 36e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5 };

/**
 * A stand-in for the exchange. Each coin is a list of [time, price]: the price holds until the next entry.
 * Candles of every size are worked out from that, so they always agree with each other.
 */
export class FakeMarket {
  prices: Record<string, [number, number][]> = {};
  /** Nothing is traded inside these times, so candles that lie wholly inside are missing. */
  outages: [number, number][] = [];
  /** Answers with an error, for every coin or only these. */
  down: boolean | string[] = false;
  calls = 0;
  /** The exchange does not know candles that close after this moment. */
  now = () => Date.now();

  private priceAt(symbol: string, time: number) {
    const list = this.prices[symbol];
    return (list.findLast(([t]) => t <= time) ?? list[0])[1];
  }

  candle(symbol: string, openTime: number, step: number): Candle {
    const outage = this.outages.find(([a, b]) => openTime >= a && openTime < b);
    const start = outage ? outage[1] : openTime;
    // The first trade after an outage belongs to the candle it happens in.
    const restarts = this.outages.filter(([, b]) => b > start && b < openTime + step).map(([, b]): [number, number] => [b, this.priceAt(symbol, b)]);
    const inside = [...this.prices[symbol], ...restarts]
      .sort(([a], [b]) => a - b)
      .filter(([t]) => t > start && t < openTime + step && !this.outages.some(([a, b]) => t >= a && t < b))
      .map(([, p]) => p);
    const open = this.priceAt(symbol, start);
    return {
      openTime,
      open,
      high: Math.max(open, ...inside),
      low: Math.min(open, ...inside),
      close: inside.at(-1) ?? open,
      volume: 1,
    };
  }

  answer = async (input: unknown): Promise<Response> => {
    this.calls++;
    const url = new URL(String(input));
    const q = url.searchParams;
    const symbol = q.get("symbol") ?? "";
    if (this.down === true || (Array.isArray(this.down) && this.down.includes(symbol))) return new Response("down", { status: 503 });
    if (url.pathname.endsWith("/ticker/price"))
      return Response.json({ symbol, price: this.priceAt(symbol, this.now()).toFixed(8) });
    if (url.pathname.endsWith("/ticker/24hr"))
      return Response.json(
        (JSON.parse(q.get("symbols")!) as string[]).map((s) => ({ symbol: s, lastPrice: String(this.prices[s]?.at(-1)?.[1] ?? 10), openPrice: "8" })),
      );
    const step = STEP[q.get("interval")!];
    const end = Math.min(Number(q.get("endTime") ?? Infinity), this.now() - step);
    const limit = Number(q.get("limit"));
    const rows: unknown[] = [];
    for (let t = Math.ceil(Number(q.get("startTime")) / step) * step; t <= end && rows.length < limit; t += step) {
      if (this.outages.some(([a, b]) => t >= a && t + step <= b)) continue;
      const c = this.candle(symbol, t, step);
      rows.push([t, String(c.open), String(c.high), String(c.low), String(c.close), "1", t + step - 1, "0"]);
    }
    return Response.json(rows);
  };

  install() {
    vi.stubGlobal("fetch", vi.fn(this.answer));
  }
}

const MINUTE = 60_000;

/** A long on BTC: entry 100, stop 90, targets 110, 120, 130. */
export const LONG = {
  symbol: "BTCUSDT",
  direction: "long" as const,
  timeframe: "1h" as const,
  pattern: null,
  entry: "100",
  stop: "90",
  targets: ["110", "120", "130"] as [string, string, string],
  reason: "Secret reason",
  marketPrice: "105",
  feesRate: "0.002",
  example: false,
};
/** The same trade upside down. */
export const SHORT = { ...LONG, direction: "short" as const, stop: "110", targets: ["90", "80", "70"] as [string, string, string], marketPrice: "95" };

export const inMinutes = (from: number, minutes: number) => new Date(from + minutes * MINUTE).toISOString();
