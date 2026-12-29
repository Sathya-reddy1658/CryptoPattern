import { expect, it } from "vitest";
import { makeRun, stateAt } from "@/components/results/replay";
import type { Candle, FullSignal, SignalEvent } from "@/lib/contracts";

const HOUR = 3_600_000;
const T0 = Date.parse("2026-01-01T00:00:00.000Z");
const iso = (hours: number) => new Date(T0 + hours * HOUR).toISOString();
const event = (kind: SignalEvent["kind"], hours: number, price: string | null, closedShare: number) => ({ kind, at: iso(hours), price, closedShare }) as SignalEvent;
const candles = [100, 100, 101, 102, 101, 100].map((open, i, all) => ({ openTime: T0 + i * HOUR, open, close: all[i + 1] ?? 100, high: 103, low: 97 }) as Candle);
const base = { symbol: "BTCUSDT", direction: "long", entry: "100", fillPrice: "100", stop: "98", targets: ["102", "104", "106"], feesRate: 0.002, createdAt: iso(0.5), closedAt: iso(5) };
const breakeven = { ...base, resultAfterFees: 0.008, events: [event("created", 0.5, null, 0), event("entry", 1, "100", 0), event("tp1", 3, "102", 0.5), event("breakeven", 5, "100", 0.5)] } as unknown as FullSignal;

it("replays a trade from waiting to its official result", () => {
  const run = makeRun(breakeven, candles, HOUR);
  expect(stateAt(breakeven, run, 0.7)).toMatchObject({ result: null, open: 0, done: false, stop: 98 });
  // Just in: only the fees are gone.
  expect(stateAt(breakeven, run, 1).result).toBeCloseTo(-0.002, 6);
  // Half closed at +2%, half still open at +1%, minus fees.
  const half = stateAt(breakeven, run, 4);
  expect(half).toMatchObject({ open: 0.5, stop: 100 });
  expect(half.result).toBeCloseTo(0.5 * 0.02 + 0.5 * 0.01 - 0.002, 6);
  expect(stateAt(breakeven, run, 6)).toMatchObject({ result: 0.008, open: 0, done: true });
});

it("turns a rising price into a loss on a short", () => {
  const short = { ...base, direction: "short", stop: "102", targets: ["98", "96", "94"], resultAfterFees: -0.022, events: [event("created", 0.5, null, 0), event("entry", 1, "100", 0), event("stopped", 3, "102", 1)] } as unknown as FullSignal;
  const run = makeRun(short, candles, HOUR);
  expect(stateAt(short, run, 2).result).toBeCloseTo(-0.012, 6);
  expect(stateAt(short, run, 3)).toMatchObject({ result: -0.022, done: true, closed: [{ share: 1, kind: "stopped" }] });
});

it("never gives a cancelled signal a result", () => {
  const cancelled = { ...base, fillPrice: null, resultAfterFees: null, events: [event("created", 0.5, null, 0), event("cancelled", 4, null, 0)] } as unknown as FullSignal;
  const run = makeRun(cancelled, candles, HOUR);
  expect(stateAt(cancelled, run, 3).result).toBeNull();
  expect(stateAt(cancelled, run, 6)).toMatchObject({ result: null, done: true, closed: [] });
});
