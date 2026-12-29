import { randomInt } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { candles as candleTable, gameRounds, gameScores } from "@/db/schema";
import type {
  Candle,
  CandleInterval,
  GameAnswerResponse,
  GameGuess,
  GameRoundResponse,
  GameTotals,
} from "@/lib/contracts";
import { HttpError } from "./http";
import { getCandles, INTERVAL_MS, SYMBOLS, type MarketSymbol } from "./market/candles";

export const VISIBLE = 24;
/** "Guess the next candle": exactly one is hidden. */
export const HIDDEN = 1;
/** What the page counts down from. */
export const TIME_LIMIT_SECONDS = 10;
/**
 * When the server stops accepting an answer. Far longer than the countdown, because players may switch the timer
 * off (accessibility) and phones can be slow. Nothing is lost: there are no prizes, and the chart cannot be looked up.
 */
export const ANSWER_WITHIN_SECONDS = 600;
/** Smaller moves are too hard to see on the chart to be a fair question. */
export const MIN_MOVE = 0.002;
/** Rounds are drawn from windows this long. */
const WINDOW = 300;
/** Charts this fresh might still be remembered from the news. */
const MIN_AGE_MS = 30 * 86_400_000;
const INTERVALS: CandleInterval[] = ["4h", "1d"];
/** Up and down rounds are dealt equally often, so guessing, or always saying "up", scores one half. */
const CHANCE_RATE = 0.5;

const pick = <T>(items: readonly T[]): T => items[randomInt(items.length)];

/** Start positions in `history` where the hidden candles end in the wanted direction. */
export function matchingStarts(history: Candle[], step: number, wanted: GameGuess): number[] {
  const starts: number[] = [];
  const length = VISIBLE + HIDDEN;
  for (let i = 0; i + length <= history.length; i++) {
    // A gap from an exchange outage would make the chart misleading.
    if (history[i + length - 1].openTime - history[i].openTime !== (length - 1) * step) continue;
    const move = history[i + length - 1].close / history[i + VISIBLE - 1].close - 1;
    if (wanted === "up" ? move >= MIN_MOVE : move <= -MIN_MOVE) starts.push(i);
  }
  return starts;
}

async function randomHistory(): Promise<{ symbol: MarketSymbol; interval: CandleInterval; history: Candle[] }> {
  const symbol = pick(Object.keys(SYMBOLS) as MarketSymbol[]);
  const interval = pick(INTERVALS);
  const step = INTERVAL_MS[interval];
  const slots = Math.floor((Date.now() - MIN_AGE_MS - SYMBOLS[symbol]) / step) - WINDOW;
  const from = SYMBOLS[symbol] + randomInt(slots) * step;
  try {
    return { symbol, interval, history: await getCandles(symbol, interval, from, from + WINDOW * step) };
  } catch (error) {
    // Exchange unreachable: use any chart we already have.
    const [saved] = await getDb()
      .select({ symbol: candleTable.symbol, interval: candleTable.interval, openTime: candleTable.openTime })
      .from(candleTable)
      .where(sql`${candleTable.interval} in ('4h', '1d') and ${candleTable.openTime} < ${Date.now() - MIN_AGE_MS}`)
      .orderBy(sql`random()`)
      .limit(1);
    if (!saved) throw error;
    const savedSymbol = saved.symbol as MarketSymbol;
    const savedStep = INTERVAL_MS[saved.interval];
    const chunk = await getDb()
      .select()
      .from(candleTable)
      .where(
        and(
          eq(candleTable.symbol, saved.symbol),
          eq(candleTable.interval, saved.interval),
          sql`${candleTable.openTime} between ${saved.openTime - WINDOW * savedStep} and ${saved.openTime}`,
        ),
      )
      .orderBy(candleTable.openTime);
    return { symbol: savedSymbol, interval: saved.interval, history: chunk };
  }
}

/** Hides the real prices, which would let a player look the chart up. */
function scaleFor(visible: Candle[]) {
  return {
    price: 100 / visible[visible.length - 1].close,
    volume: 100 / Math.max(...visible.map((c) => c.volume), Number.MIN_VALUE),
  };
}

const round = (n: number) => Number(n.toFixed(4));

export async function startRound(userId: string | null): Promise<GameRoundResponse> {
  const wanted: GameGuess = randomInt(2) === 0 ? "up" : "down";
  for (let attempt = 0; attempt < 8; attempt++) {
    const { symbol, interval, history } = await randomHistory();
    const starts = matchingStarts(history, INTERVAL_MS[interval], wanted);
    if (starts.length === 0) continue;
    const start = pick(starts);
    const visible = history.slice(start, start + VISIBLE);
    const scale = scaleFor(visible);
    if (!Number.isFinite(scale.price) || !Number.isFinite(scale.volume)) continue;
    const [saved] = await getDb()
      .insert(gameRounds)
      .values({
        userId,
        symbol,
        interval,
        startTime: visible[0].openTime,
        visibleCount: VISIBLE,
        hiddenCount: HIDDEN,
        answer: wanted,
        chanceRate: CHANCE_RATE,
        answerBy: sql`now() + make_interval(secs => ${ANSWER_WITHIN_SECONDS})`,
      })
      .returning({ id: gameRounds.id });
    return {
      roundId: saved.id,
      interval,
      candles: visible.map((c) => ({
        open: round(c.open * scale.price),
        high: round(c.high * scale.price),
        low: round(c.low * scale.price),
        close: round(c.close * scale.price),
        volume: round(c.volume * scale.volume),
      })),
      hiddenCount: HIDDEN,
      timeLimitSeconds: TIME_LIMIT_SECONDS,
    };
  }
  throw new HttpError(502, "MARKET_DATA_UNAVAILABLE", "No chart is available right now. Please try again.");
}

export async function answerRound(
  roundId: string,
  guess: GameGuess | null,
  userId: string | null,
): Promise<GameAnswerResponse> {
  const notFound = new HttpError(404, "NOT_FOUND", "This round does not exist.");
  const [found] = await getDb().select().from(gameRounds).where(eq(gameRounds.id, roundId));
  // A round dealt to one account cannot be answered by anyone else.
  if (!found || (found.userId !== null && found.userId !== userId)) throw notFound;

  // Read the chart first: if that fails, the player can try the same answer again.
  const step = INTERVAL_MS[found.interval];
  const total = found.visibleCount + found.hiddenCount;
  const shown = await getCandles(
    found.symbol as MarketSymbol,
    found.interval,
    found.startTime,
    found.startTime + total * step,
  );
  const visible = shown.slice(0, found.visibleCount);

  const { correct, totals } = await getDb().transaction(async (tx) => {
    const inTime = sql`${gameRounds.answerBy} >= now()`;
    const [answered] = await tx
      .update(gameRounds)
      .set({
        answeredAt: sql`now()`,
        guess: sql`case when ${inTime} then ${guess}::text end`,
        correct: sql`${inTime} and ${guess}::text is not distinct from ${gameRounds.answer}`,
        userId: found.userId ?? userId,
      })
      .where(and(eq(gameRounds.id, roundId), isNull(gameRounds.answeredAt)))
      .returning({ correct: gameRounds.correct });
    if (!answered) throw new HttpError(409, "ALREADY_ANSWERED", "This round was already answered.");
    const correct = answered.correct === true;
    return { correct, totals: userId ? await addToScore(tx, userId, correct, found.chanceRate) : null };
  });

  return {
    roundId,
    correct,
    answer: found.answer,
    symbol: found.symbol,
    revealed: shown.slice(found.visibleCount),
    scale: scaleFor(visible),
    chanceRate: found.chanceRate,
    totals,
  };
}

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

const totalColumns = {
  played: gameScores.played,
  correct: gameScores.correct,
  currentStreak: gameScores.currentStreak,
  bestStreak: gameScores.bestStreak,
  expectedByChance: gameScores.expectedByChance,
};

async function addToScore(tx: Tx, userId: string, correct: boolean, chanceRate: number): Promise<GameTotals> {
  const hit = correct ? 1 : 0;
  const nextStreak = correct ? sql`${gameScores.currentStreak} + 1` : sql`0`;
  const [totals] = await tx
    .insert(gameScores)
    .values({ userId, played: 1, correct: hit, currentStreak: hit, bestStreak: hit, expectedByChance: chanceRate })
    .onConflictDoUpdate({
      target: gameScores.userId,
      set: {
        played: sql`${gameScores.played} + 1`,
        correct: sql`${gameScores.correct} + ${hit}`,
        currentStreak: nextStreak,
        bestStreak: sql`greatest(${gameScores.bestStreak}, ${nextStreak})`,
        expectedByChance: sql`${gameScores.expectedByChance} + ${chanceRate}`,
      },
    })
    .returning(totalColumns);
  return totals;
}

export async function getTotals(userId: string): Promise<GameTotals> {
  const [totals] = await getDb().select(totalColumns).from(gameScores).where(eq(gameScores.userId, userId));
  return totals ?? { played: 0, correct: 0, currentStreak: 0, bestStreak: 0, expectedByChance: 0 };
}
