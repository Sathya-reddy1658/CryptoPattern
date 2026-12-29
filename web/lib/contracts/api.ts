import type { Locale } from "./content";
import type { PaperExport } from "./paper";
import type { AlertSettings, JournalTrade, RiskSettings } from "./pro";
import type { SignalEventKind } from "./signals";
import type { WaitlistName } from "./waitlist";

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
  /** Signed in, but this needs PRO. */
  | "PRO_REQUIRED"
  | "NOT_FOUND"
  | "INVALID_CODE"
  /** New account without the 18+ and privacy confirmations. */
  | "CONSENT_REQUIRED"
  | "RATE_LIMITED"
  | "LIMIT_REACHED"
  | "MARKET_DATA_UNAVAILABLE"
  | "EMAIL_UNAVAILABLE"
  /** The owner paused this for a while. Reading still works. */
  | "SWITCHED_OFF"
  | "SERVER_ERROR";

// GET /api/market/candles?symbol&interval&from&to
// Symbols: every coin a signal can use (SYMBOLS in server/market/symbols.ts). At most 1500 candles per request.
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

// GET /api/market/tickers: 12 major coins, for the ticker bar. Ask at most every 15 seconds.

export interface Ticker {
  /** For example "BTCUSDT". */
  symbol: string;
  /** For example "BTC". */
  coin: string;
  price: number;
  /** Change over 24 hours as a fraction: 0.021 means +2.1%. */
  change24h: number;
}

export interface TickersResponse {
  tickers: Ticker[];
  /** When these prices were fetched. Null when there are none yet. */
  updatedAt: string | null;
  /** True when the exchange is not answering: show the prices as old, never as live. */
  stale: boolean;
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

/** One level of content/course.json. */
export interface LevelProgress {
  level: number;
  completedLessons: number;
  totalLessons: number;
  /** When every lesson in it was first finished. It stays, even if lessons are added later. Null until then. */
  completedAt: string | null;
}

export interface ProgressResponse {
  lessons: LessonProgress[];
  streak: LearningStreak;
  /** Always sent by the server. Optional so that progress kept on the device still fits this type. */
  levels?: LevelProgress[];
}

export interface ProgressUpdateRequest {
  lessonSlug: string;
  locale: Locale;
  status: LessonStatus;
}

/** POST returns the full updated progress. */
export type ProgressUpdateResponse = ProgressResponse;

// Signals and results: see signals.ts. Waiting list: see waitlist.ts.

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
  plans: { plan: string; startsAt: string; endsAt: string | null }[];
  waitlists: { list: WaitlistName; joinedAt: string }[];
  consents: ConsentRecord[];
  journal: JournalTrade[];
  alerts: AlertSettings | null;
  /** Signal emails sent, or tried, in the last 30 days. */
  signalEmails: { signalId: string; event: SignalEventKind; sentAt: string | null }[];
  riskSettings: RiskSettings | null;
  /** Null if paper trading was never used while signed in. */
  paperTrading: PaperExport | null;
  /** Questions asked to the assistant today. The words are never kept. */
  assistantQuestionsToday: number;
}
