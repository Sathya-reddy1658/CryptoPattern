import type { CandleInterval, GameAnswerResponse, GameGuess, GameRoundResponse } from "@/lib/contracts";

/** Row: open time, open, high, low, close, volume. The last row is the hidden answer. */
export interface MockRound {
  id: string;
  symbol: string;
  interval: string;
  rows: number[][];
}

export function roundFrom(r: MockRound): GameRoundResponse {
  return {
    roundId: r.id,
    interval: r.interval as CandleInterval,
    candles: r.rows.slice(0, -1).map(([, open, high, low, close, volume]) => ({ open, high, low, close, volume })),
    timeLimitSeconds: 10,
  };
}

export function answerFor(r: MockRound, guess: GameGuess | null): GameAnswerResponse {
  const [openTime, open, high, low, close, volume] = r.rows[r.rows.length - 1];
  const answer: GameGuess = close >= open ? "up" : "down";
  return {
    roundId: r.id,
    correct: guess === answer,
    answer,
    symbol: r.symbol,
    revealed: [{ openTime, open, high, low, close, volume }],
    chanceRate: 0.5,
    totals: null,
  };
}
