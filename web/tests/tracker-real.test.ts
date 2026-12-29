import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { Candle } from "@/lib/contracts";
import { advance, type CandleSource } from "@/server/signals/engine";
import type { CreatedPayload } from "@/server/signals/hash";
import { startState, type NewEvent } from "@/server/signals/state";

/*
 * Follows hundreds of random signals through real price moves and compares every event with a second, much
 * simpler tracker that walks through every single second. The two share no code.
 */
type Row = [number, number, number, number, number];
type Interval = "1h" | "1m" | "1s";
const STEP = { "1h": 3_600_000, "1m": 60_000, "1s": 1_000 };

function load(name: string) {
  const data = JSON.parse(gunzipSync(readFileSync(`tests/fixtures/${name}.json.gz`)).toString()) as Record<Interval, Row[]>;
  const candles = (interval: Interval): Candle[] =>
    data[interval].map(([t, open, high, low, close]) => ({ openTime: t * 1000, open, high, low, close, volume: 0 }));
  return { "1h": candles("1h"), "1m": candles("1m"), "1s": candles("1s") };
}
type Market = ReturnType<typeof load>;

/** Answers like the exchange, and never shows a candle that had not closed yet at `now`. */
function sourceOf(market: Market, now = Infinity): CandleSource {
  const known = (interval: Interval) => market[interval].filter((c) => c.openTime + STEP[interval] <= now);
  return {
    range: async (interval, from, to) => known(interval as Interval).filter((c) => c.openTime >= from && c.openTime < to),
    next: async (interval, from) => known(interval as Interval).find((c) => c.openTime >= from) ?? null,
  };
}

/** Repeatable random numbers. */
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomPlan(random: () => number, market: Market) {
  const list = market["1s"];
  const start = list[Math.floor(random() * list.length * 0.7)];
  const long = random() < 0.5;
  const sign = long ? 1 : -1;
  const entry = start.open * (1 + (random() - 0.5) * 0.03);
  const risk = entry * (0.002 + random() * 0.03);
  const at = (r: number) => (entry + sign * r * risk).toFixed(2);
  const [a, b, c] = [0.3 + random(), 0.3 + random(), 0.3 + random()];
  const plan: CreatedPayload = {
    symbol: "BTCUSDT",
    direction: long ? "long" : "short",
    timeframe: "1h",
    pattern: null,
    entry: entry.toFixed(2),
    stop: at(-1),
    targets: [at(a), at(a + b), at(a + b + c)],
    reason: "",
    expiresAt: new Date(Math.ceil((start.openTime + (0.2 + random() * 6) * 3_600_000) / 60_000) * 60_000).toISOString(),
    marketPrice: String(start.open),
    feesRate: "0.002",
    example: true,
    salt: "",
  };
  return { plan, from: start.openTime, reference: start.open };
}

/** The simple tracker: one loop, one second at a time, prices only, no exact decimals. */
function secondBySecond(market: Market, { plan, from, reference }: ReturnType<typeof randomPlan>, to: number) {
  const long = plan.direction === "long";
  const [entry, tp1, tp2, tp3] = [plan.entry, ...plan.targets].map(Number);
  const targets = [tp1, tp2, tp3];
  let stop = Number(plan.stop);
  let hit = -1;
  let fill = 0;
  const out: [string, number, number][] = [];
  for (const c of market["1s"]) {
    if (c.openTime < from || c.openTime >= to) continue;
    const reaches = (price: number, up: boolean) => (up ? c.high >= price : c.low <= price);
    if (hit === -1) {
      if (c.openTime >= Date.parse(plan.expiresAt)) break;
      const mustRise = reference < entry;
      if (!reaches(entry, mustRise)) continue;
      const breakout = mustRise === long;
      fill = breakout ? (long ? Math.max(entry, c.open) : Math.min(entry, c.open)) : entry;
      hit = 0;
      out.push(["entry", c.openTime, fill]);
      if (reaches(stop, !long)) {
        const jumped = !breakout && (long ? c.open < stop : c.open > stop);
        return [...out, ["stopped", c.openTime, jumped ? c.open : stop]];
      }
      continue;
    }
    const kind = ["stopped", "breakeven", "trailing_stop"];
    if (reaches(stop, !long)) return [...out, [kind[hit], c.openTime, long ? Math.min(stop, c.open) : Math.max(stop, c.open)]];
    const before = hit;
    while (hit < 3 && reaches(targets[hit], long)) {
      out.push([`tp${hit + 1}`, c.openTime, targets[hit]]);
      hit++;
      if (hit === 3) return out;
      stop = hit === 1 ? fill : tp1;
    }
    if (hit > before && (long ? c.close <= stop : c.close >= stop)) return [...out, [kind[hit], c.openTime, stop]];
  }
  if (hit === -1 && Date.parse(plan.expiresAt) <= to) out.push(["expired", Date.parse(plan.expiresAt), 0]);
  return out;
}

const brief = (events: NewEvent[]) => events.map((e) => [e.kind, Date.parse(e.at), Number(e.price ?? 0)]);

describe.each(["btc-crash-2021-05-19", "btc-outage-2021-04-25"])("real prices: %s", (name) => {
  const market = load(name);
  const end = market["1h"].at(-1)!.openTime + STEP["1h"];
  const all = sourceOf(market);
  const random = randomFrom(20210519);
  const cases = Array.from({ length: 400 }, () => randomPlan(random, market));

  it("finds exactly what a second-by-second walk finds, for 400 signals", async () => {
    const seen = new Map<string, number>();
    for (const c of cases) {
      const { events } = await advance(startState(c.plan), c.reference, c.from, end, all);
      expect(brief(events), JSON.stringify(c)).toEqual(secondBySecond(market, c, end));
      for (const e of events) seen.set(e.kind, (seen.get(e.kind) ?? 0) + 1);
    }
    // The comparison means something only if every kind of event really came up.
    for (const kind of ["entry", "tp1", "tp2", "tp3", "stopped", "breakeven", "trailing_stop", "expired"])
      expect(seen.get(kind) ?? 0, kind).toBeGreaterThanOrEqual(3);
  }, 60_000);

  it("gives the same answer however often, and whenever, it runs", async () => {
    for (const c of cases.slice(0, 120)) {
      const once = await advance(startState(c.plan), c.reference, c.from, end, all);
      let state = startState(c.plan);
      let at = c.from;
      const events: NewEvent[] = [];
      for (let now = c.from; now < end; ) {
        now = Math.min(end, now + Math.ceil(random() * 9000) * 1000);
        const run = await advance(state, c.reference, at, now, sourceOf(market, now));
        ({ state, checkedUntil: at } = run);
        events.push(...run.events);
        if (state.finishedAt) break;
      }
      expect(brief(events)).toEqual(brief(once.events));
    }
  }, 60_000);
});

it("the outage recording really has a gap of almost five hours", () => {
  const times = load("btc-outage-2021-04-25")["1m"].map((c) => c.openTime);
  expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeGreaterThan(4.5 * 3_600_000);
});
