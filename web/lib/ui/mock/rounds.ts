import type { CandleInterval, GameGuess } from "@/lib/contracts";
import type { Answer, Round } from "../backend-types";

/** Row: open time, open, high, low, close, volume. The last row is the hidden answer. */
export interface MockRound {
  id: string;
  symbol: string;
  interval: string;
  rows: number[][];
}

/** Like the backend: the last visible close becomes 100, so nobody can look the chart up by price. */
function scaleFor(r: MockRound) {
  const visible = r.rows.slice(0, -1);
  return { price: 100 / visible[visible.length - 1][4], volume: 100 / Math.max(...visible.map((x) => x[5])) };
}

export function roundFrom(r: MockRound): Round {
  const s = scaleFor(r);
  return {
    roundId: r.id,
    interval: r.interval as CandleInterval,
    candles: r.rows.slice(0, -1).map(([, open, high, low, close, volume]) => ({
      open: open * s.price,
      high: high * s.price,
      low: low * s.price,
      close: close * s.price,
      volume: volume * s.volume,
    })),
    hiddenCount: 1,
    timeLimitSeconds: 10,
  };
}

export function answerFor(r: MockRound, guess: GameGuess | null): Answer {
  const [openTime, open, high, low, close, volume] = r.rows[r.rows.length - 1];
  const answer: GameGuess = close > r.rows[r.rows.length - 2][4] ? "up" : "down";
  return {
    roundId: r.id,
    correct: guess === answer,
    answer,
    symbol: r.symbol,
    revealed: [{ openTime, open, high, low, close, volume }],
    scale: scaleFor(r),
    chanceRate: 0.5,
    totals: null,
  };
}
