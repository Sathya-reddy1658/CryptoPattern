import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as answer } from "@/app/api/game/answer/route";
import { GET as startRoundRoute } from "@/app/api/game/round/route";
import { GET as candlesRoute } from "@/app/api/market/candles/route";
import { getDb } from "@/db/client";
import { candleChunks, candles, gameRounds, gameScores } from "@/db/schema";
import type { GameAnswerResponse, GameGuess, GameRoundResponse } from "@/lib/contracts";
import { ANSWER_WITHIN_SECONDS, HIDDEN, matchingStarts, VISIBLE } from "@/server/game";
import { getCandles, INTERVAL_MS } from "@/server/market/candles";
import { captureEmails, get, post, signIn, createTestDatabase } from "./setup";

createTestDatabase();

/** A stand-in for the exchange with a made-up but repeatable price curve. */
const exchange = vi.fn(async (input: unknown) => {
  const q = new URL(String(input)).searchParams;
  const step = INTERVAL_MS[q.get("interval") as "4h"];
  const rows: unknown[] = [];
  for (let t = Math.ceil(Number(q.get("startTime")) / step) * step; t <= Number(q.get("endTime")); t += step) {
    const close = 1000 + 400 * Math.sin(t / step / 7) + ((t / step) % 13);
    rows.push([t, String(close - 1), String(close + 5), String(close - 5), String(close), "12.5", t + step - 1, "0"]);
  }
  return Response.json(rows);
});

let cookie: string;
beforeAll(async () => {
  const emails = captureEmails();
  cookie = await signIn(emails, "player@example.com");
});
beforeEach(() => {
  exchange.mockClear();
  vi.stubGlobal("fetch", exchange);
});

const start = async (as = "") => {
  const response = await startRoundRoute(get("/api/game/round", as));
  expect(response.status).toBe(200);
  return (await response.json()) as GameRoundResponse;
};
const send = (roundId: string, guess: GameGuess | null, as = "") => answer(post("/api/game/answer", { roundId, guess }, as));
const truth = async (roundId: string) => (await getDb().select().from(gameRounds).where(eq(gameRounds.id, roundId)))[0];
const opposite = (g: GameGuess): GameGuess => (g === "up" ? "down" : "up");

describe("a round", () => {
  it("hides the answer, coin, dates and real prices", async () => {
    const round = await start();
    expect(round.candles).toHaveLength(24);
    expect(round).toMatchObject({ hiddenCount: 1, timeLimitSeconds: 10 });
    expect(Object.keys(round).sort()).toEqual(["candles", "hiddenCount", "interval", "roundId", "timeLimitSeconds"]);
    expect(Object.keys(round.candles[0]).sort()).toEqual(["close", "high", "low", "open", "volume"]);
    expect(round.candles.at(-1)!.close).toBe(100);
  });

  it("deals up and down about equally, so pure guessing scores one half", async () => {
    const ids = await Promise.all(Array.from({ length: 100 }, () => start().then((r) => r.roundId)));
    const ups = (await Promise.all(ids.map(truth))).filter((r) => r.answer === "up").length;
    // Outside this range happens by chance less than once in 100,000 runs.
    expect(ups).toBeGreaterThan(27);
    expect(ups).toBeLessThan(73);
  });

  it("skips next candles that move too little to see", () => {
    const chart = (last: number) =>
      Array.from({ length: VISIBLE + HIDDEN }, (_, i) => ({ openTime: i, open: 1, high: 1, low: 1, close: i < VISIBLE ? 1000 : last, volume: 1 }));
    expect(matchingStarts(chart(1001), 1, "up")).toEqual([]);
    expect(matchingStarts(chart(999), 1, "down")).toEqual([]);
    expect(matchingStarts(chart(1003), 1, "up")).toEqual([0]);
    expect(matchingStarts(chart(997), 1, "down")).toEqual([0]);
  });

  it("skips charts with gaps", () => {
    const chart = Array.from({ length: VISIBLE + HIDDEN }, (_, i) => ({ openTime: i, open: 1, high: 1, low: 1, close: i + 1, volume: 1 }));
    expect(matchingStarts(chart, 1, "up")).toEqual([0]);
    expect(matchingStarts(chart, 1, "down")).toEqual([]);
    chart.at(-1)!.openTime += 5;
    expect(matchingStarts(chart, 1, "up")).toEqual([]);
  });
});

describe("scoring", () => {
  it("scores on the server and reveals the real candles", async () => {
    const round = await start();
    const { answer: right, symbol } = await truth(round.roundId);
    const result = (await (await send(round.roundId, right)).json()) as GameAnswerResponse;
    expect(result).toMatchObject({ correct: true, answer: right, symbol, chanceRate: 0.5, totals: null });
    expect(result.revealed).toHaveLength(HIDDEN);
    const lastShown = round.candles.at(-1)!.close;
    const end = result.revealed.at(-1)!.close * result.scale.price;
    expect(end > lastShown ? "up" : "down").toBe(right);
  });

  it("accepts one answer, even when several arrive together", async () => {
    const { roundId } = await start(cookie);
    const { answer: right } = await truth(roundId);
    const statuses = (await Promise.all(Array.from({ length: 6 }, () => send(roundId, right, cookie)))).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 409, 409, 409, 409, 409]);
    expect((await getDb().select().from(gameScores))[0]).toMatchObject({ played: 1, correct: 1 });
  });

  it("keeps totals, streaks and the chance baseline", async () => {
    let totals;
    for (const plan of ["right", "wrong", "right", "right", "none"]) {
      const { roundId } = await start(cookie);
      const { answer: right } = await truth(roundId);
      const guess = plan === "none" ? null : plan === "right" ? right : opposite(right);
      const result = (await (await send(roundId, guess, cookie)).json()) as GameAnswerResponse;
      expect(result.correct).toBe(plan === "right");
      totals = result.totals;
    }
    expect(totals).toEqual({ played: 6, correct: 4, currentStreak: 0, bestStreak: 2, expectedByChance: 3 });
  });

  it("accepts an answer long after the countdown, for players who switch the timer off", async () => {
    const { roundId } = await start();
    const almostTooLate = ANSWER_WITHIN_SECONDS - 5;
    await getDb()
      .update(gameRounds)
      .set({ answerBy: sql`${gameRounds.answerBy} - make_interval(secs => ${almostTooLate})` })
      .where(eq(gameRounds.id, roundId));
    const { answer: right } = await truth(roundId);
    expect(await (await send(roundId, right)).json()).toMatchObject({ correct: true });
  });

  it("counts a late answer as wrong", async () => {
    const { roundId } = await start();
    await getDb().update(gameRounds).set({ answerBy: sql`now() - interval '1 second'` }).where(eq(gameRounds.id, roundId));
    const { answer: right } = await truth(roundId);
    expect(await (await send(roundId, right)).json()).toMatchObject({ correct: false });
    expect(await truth(roundId)).toMatchObject({ guess: null, correct: false });
  });

  it("refuses other people's rounds, unknown rounds and bad input", async () => {
    const { roundId } = await start(cookie);
    expect((await send(roundId, "up")).status).toBe(404);
    expect((await send("00000000-0000-4000-8000-000000000000", "up")).status).toBe(404);
    expect((await send("nope", "up")).status).toBe(400);
    expect((await send(roundId, "sideways" as GameGuess, cookie)).status).toBe(400);
  });
});

describe("candles", () => {
  const day = INTERVAL_MS["1d"];
  const from = Date.UTC(2021, 0, 1);
  const query = (extra: object) =>
    `/api/market/candles?${new URLSearchParams({ symbol: "BTCUSDT", interval: "1d", from: String(from), to: String(from + 10 * day), ...extra })}`;

  it("fetches once, then serves from the database", async () => {
    await getDb().delete(candles);
    await getDb().delete(candleChunks);
    const first = await (await candlesRoute(get(query({})))).json();
    expect(first.candles).toHaveLength(10);
    expect(first.candles[0].openTime).toBe(from);
    const calls = exchange.mock.calls.length;
    expect(calls).toBeGreaterThan(0);
    expect(await (await candlesRoute(get(query({})))).json()).toEqual(first);
    expect(exchange).toHaveBeenCalledTimes(calls);
  });

  it("never returns the candle still forming, and picks up new ones once closed", async () => {
    const noon = Date.UTC(2026, 5, 10, 12);
    const read = (now: number) => getCandles("ETHUSDT", "1d", noon - 5 * day, noon + 5 * day, now);
    const before = await read(noon);
    expect(before.at(-1)!.openTime).toBe(Date.UTC(2026, 5, 9));
    exchange.mockClear();
    await read(noon + 3_600_000);
    expect(exchange).not.toHaveBeenCalled();
    expect((await read(noon + day)).at(-1)!.openTime).toBe(Date.UTC(2026, 5, 10));
  });

  it("refuses unknown coins, bad times and very long ranges", async () => {
    for (const bad of [{ symbol: "RELIANCE" }, { interval: "1m" }, { from: "x" }, { to: "1" }, { from: "0" }])
      expect((await candlesRoute(get(query(bad)))).status).toBe(400);
  });

  it("answers 502 without details when the exchange is down, while the game uses saved charts", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await getCandles("BTCUSDT", "4h", from, from + 400 * INTERVAL_MS["4h"]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("secret detail", { status: 503 })));
    const response = await candlesRoute(get(query({ symbol: "XRPUSDT" })));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("secret");
    expect((await start()).candles).toHaveLength(VISIBLE);
  });
});
