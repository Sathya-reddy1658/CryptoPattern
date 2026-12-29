import type { Locale } from "./content";

/*
 * Request and response types for the routes in app/api/.
 * Candle times are Unix milliseconds (UTC). All other times are ISO 8601 UTC strings.
 * Rates are fractions: 0.5 means 50%.
 */

/** Body of every non-2xx response. A 429 also has a Retry-After header, in seconds. */
export interface ApiError {
  error: { code: ApiErrorCode; message: string };
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "ALREADY_ANSWERED"
  | "INVALID_CODE"
  /** New account without the 18+ and privacy confirmations. */
  | "CONSENT_REQUIRED"
  | "RATE_LIMITED"
  | "LIMIT_REACHED"
  | "MARKET_DATA_UNAVAILABLE"
  | "EMAIL_UNAVAILABLE"
  | "SERVER_ERROR";

// GET /api/market/candles?symbol&interval&from&to
// Symbols: BTCUSDT, ETHUSDT, SOLUSDT, XRPUSDT, ADAUSDT. At most 1500 candles per request.
// Only finished candles are returned, never the one still forming.

export type CandleInterval = "15m" | "1h" | "4h" | "1d" | "1w";

export interface Candle {
  /** Unix milliseconds, UTC. */
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CandlesQuery {
  /** For example "BTCUSDT". */
  symbol: string;
  interval: CandleInterval;
  /** Unix milliseconds, inclusive. */
  from: number;
  /** Unix milliseconds, exclusive. */
  to: number;
}

export interface CandlesResponse {
  symbol: string;
  interval: CandleInterval;
  /** Oldest first. */
  candles: Candle[];
}

// GET /api/game/round

/**
 * Has no time, and prices are rescaled so the last visible close is 100 (largest visible volume is 100),
 * so a player cannot look the chart up.
 */
export type GameCandle = Omit<Candle, "openTime">;

export interface GameRoundResponse {
  roundId: string;
  interval: CandleInterval;
  /** Oldest first. The answer is not included. */
  candles: GameCandle[];
  /** How many candles are hidden. The question is whether the last one closes above or below the last visible close. */
  hiddenCount: number;
  /**
   * Length of the on-screen countdown. The server accepts answers for 10 minutes, so players who switch the timer
   * off are scored normally. When the countdown ends, send `guess: null`.
   */
  timeLimitSeconds: number;
}

// POST /api/game/answer

export type GameGuess = "up" | "down";

export interface GameAnswerRequest {
  roundId: string;
  /** Null when the player ran out of time. */
  guess: GameGuess | null;
}

export interface GameAnswerResponse {
  roundId: string;
  correct: boolean;
  answer: GameGuess;
  /** What the chart was, shown only after answering. */
  symbol: string;
  /** The candles that were hidden, oldest first, with real times and prices. */
  revealed: Candle[];
  /** Multiply real values by these to draw `revealed` on the same scale as the round's candles. */
  scale: { price: number; volume: number };
  /** Score expected from pure guessing. */
  chanceRate: number;
  /** Null when the player is not signed in. */
  totals: GameTotals | null;
}

export interface GameTotals {
  played: number;
  correct: number;
  currentStreak: number;
  bestStreak: number;
  /** Correct answers that pure guessing would be expected to get over the same rounds. */
  expectedByChance: number;
}

// GET and POST /api/progress (401 when not signed in: keep progress on the device instead)

export type LessonStatus = "started" | "completed";

export interface LessonProgress {
  lessonSlug: string;
  status: LessonStatus;
  updatedAt: string;
}

export interface LearningStreak {
  currentDays: number;
  longestDays: number;
  /** YYYY-MM-DD in India time, or null if there is no activity yet. */
  lastActiveDate: string | null;
  freezeDaysLeft: number;
}

export interface ProgressResponse {
  lessons: LessonProgress[];
  streak: LearningStreak;
}

export interface ProgressUpdateRequest {
  lessonSlug: string;
  locale: Locale;
  status: LessonStatus;
}

/** POST returns the full updated progress. */
export type ProgressUpdateResponse = ProgressResponse;

// POST /api/quiz/result

export interface QuizResultRequest {
  quizId: string;
  /** Result key, for example a trader type or "passed". */
  outcome: string;
  /** Question id to chosen option id. */
  answers: Record<string, string>;
}

export interface QuizResultResponse {
  /** False when the visitor is not signed in, so nothing was stored. */
  saved: boolean;
}

// GET /api/signals (404 with ApiError unless the feature flag is on)

/**
 * How a typed price compared with the live market price when the entry was saved.
 * "far-from-market" is more than 1% away. "not-verified" means the live price could not be fetched.
 */
export type PriceCheck = "near-market" | "far-from-market" | "not-verified";

interface SignalBase {
  id: string;
  /** Position in the append-only log, starting at 1. */
  sequence: number;
  symbol: string;
  direction: "long" | "short";
  /** Prices are decimal strings so hashing never depends on number rounding. */
  entry: string;
  stop: string;
  targets: string[];
  reason: string;
  /** Live price fetched by the server when the call was saved. Null when not verified. */
  marketPrice: string | null;
  priceCheck: PriceCheck;
  createdAt: string;
  /** Hash of the previous log entry. Null for the first entry. */
  previousHash: string | null;
  hash: string;
}

export interface OpenSignal extends SignalBase {
  status: "open";
}

export interface ClosedSignal extends SignalBase {
  status: "closed";
  closedAt: string;
  exit: string;
  /** Round-trip fees used in the result, as a decimal string fraction. */
  feesRate: string;
  /** Signed result after fees, as a fraction, with no leverage. */
  resultAfterFees: number;
  /** Optional comment written when the call was closed. May be empty. */
  closeNote: string;
  /** The same check for the exit price. */
  exitMarketPrice: string | null;
  exitPriceCheck: PriceCheck;
  /** The close is its own entry in the same chain, so the original call is never edited. */
  closeEntry: { sequence: number; previousHash: string | null; hash: string };
}

export type Signal = OpenSignal | ClosedSignal;

/** The whole log, open entries included. Deliberately has no win rate. */
export interface SignalsResponse {
  signals: Signal[];
}

// POST /api/account/delete (signed in)
// For people without a session, link to GET /api/account/delete: a plain page that emails a deletion link.

export interface AccountDeleteRequest {
  confirm: true;
}

export interface AccountDeleteResponse {
  deleted: true;
}

// GET /api/account/export

export interface ConsentRecord {
  /** For example "age_18_plus" or "privacy_policy". */
  kind: string;
  /** Version of the text the person agreed to. */
  version: string;
  givenAt: string;
}

export interface AccountExportResponse {
  exportedAt: string;
  account: { email: string; createdAt: string; signInMethods: string[] };
  progress: ProgressResponse;
  quizResults: (QuizResultRequest & { createdAt: string })[];
  gameTotals: GameTotals;
  gameRounds: {
    /** Null for a round that was never answered. */
    symbol: string | null;
    interval: CandleInterval;
    guess: GameGuess | null;
    correct: boolean | null;
    createdAt: string;
  }[];
  plans: { plan: string; startsAt: string; endsAt: string | null }[];
  consents: ConsentRecord[];
}
