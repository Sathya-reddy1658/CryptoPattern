import type { CandleInterval } from "./api";
import type { Locale } from "./content";
import type { FullSignal, SignalDirection } from "./signals";

/*
 * What PRO adds: lessons, journal, signal emails, trade breakdowns and saved risk settings.
 * The server decides who has PRO. A signed-in person without it gets 403 PRO_REQUIRED, a visitor 401 UNAUTHENTICATED.
 * Rates are fractions: 0.01 means 1%. Money is in rupees. Trade prices are decimal strings.
 */

// GET /api/plan (open to everyone). The price alone can also be read in a page from config/plan.ts.

export interface PlanPrice {
  currency: "INR";
  monthly: number;
  yearly: number;
  /** Saved in a year by paying yearly. */
  yearlySaving: number;
  /** The same as a fraction of twelve monthly payments. */
  yearlySavingRate: number;
}

export interface PlanResponse {
  price: PlanPrice;
  /** False: nothing can be bought yet, so the button joins the waiting list. */
  paymentsOpen: boolean;
  free: {
    journalTrades: number;
    /** Open signals everyone sees in full. The owner can change it. */
    openSignals: number;
    breakdowns: number;
  };
}

// GET /api/lessons/pro/[slug]?locale=en
// Pages should call readProLesson() in server/lessons/pro.ts instead: MDX must be turned into HTML on the server.

export interface ProLessonResponse {
  slug: string;
  locale: Locale;
  title: string;
  /** The whole lesson as MDX, without frontmatter. */
  body: string;
  updatedAt: string;
}

/** What readProLesson() answers. The body exists only in the last case. */
export type ProLessonResult =
  | { access: "signed-out" }
  | { access: "pro-required" }
  /** The visitor has PRO, but this lesson has not been added to the database. */
  | { access: "missing" }
  | { access: "open"; lesson: ProLessonResponse };

// Journal. 20 trades free, no limit with PRO.
// GET    /api/journal?cursor&paper  a page of trades. paper=true or false shows only those, left out shows both
// PUT    /api/journal/[id]          add or replace one. The page makes the id with crypto.randomUUID(), so a
//                                   double tap or a retry saves one trade. 409 LIMIT_REACHED when the free 20 are used
// DELETE /api/journal/[id]
// GET    /api/journal/export        CSV file, for everyone
// GET    /api/journal/stats?paper   PRO only. Real trades, or only paper trades with paper=true. Never both together

export type JournalMistake =
  | "no-plan"
  | "no-stop"
  | "moved-stop"
  | "too-big"
  | "entered-late"
  | "closed-early"
  | "revenge-trade"
  | "other";

export interface JournalTradeInput {
  /** For example "BTC/USDT". Up to 20 letters, digits and / - . : _ */
  market: string;
  direction: SignalDirection;
  openedAt: string;
  /** Closing time and exit price go together. Both null while the trade is open. */
  closedAt: string | null;
  entry: string;
  exit: string | null;
  stop: string | null;
  /** Size of the whole position in rupees, not the margin. */
  amount: number | null;
  /** All fees and funding in rupees. Needs an amount. */
  fees: number | null;
  /** Name of the setup, for example "bull-flag". Free text up to 60 characters. */
  setup: string | null;
  mistakes: JournalMistake[];
  note: string | null;
  /** The signal it followed, if any. */
  signalId: string | null;
  /** True for practice with virtual money. Left out means a real trade. */
  paper?: boolean;
}

export interface JournalTrade extends JournalTradeInput {
  id: string;
  paper: boolean;
  /** Worked out by the server. Null while open. After fees if amount and fees are given, before fees if not. */
  result: number | null;
  /** The same in rupees. Null without an amount. */
  resultAmount: number | null;
  /** Result divided by the risk to the stop: 2 means twice the risk. Null without a stop on the losing side of the entry. */
  resultR: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface JournalResponse {
  /** Latest opened first, 50 at a time. */
  trades: JournalTrade[];
  nextCursor: string | null;
  /** All saved trades, real and paper. Both count towards the limit. */
  total: number;
  /** Null means no limit. */
  limit: number | null;
  /** False once the limit is reached. Existing trades can still be read, changed, deleted and exported. */
  canAdd: boolean;
}

export interface JournalTradeResponse {
  trade: JournalTrade;
}

export interface JournalDeleteResponse {
  deleted: true;
}

export interface JournalGroup {
  /** Setup name, mistake, weekday "0" (Monday) to "6", or hour block "0", "4" to "20" in India time. Null means none was written. */
  key: string | null;
  trades: number;
  wins: number;
  averageResult: number;
  /** Rupees, over trades with an amount. Null if none has one. */
  totalAmount: number | null;
  /** Over trades with a usable stop. Null if none has one. */
  averageR: number | null;
}

/** Closed trades only. */
export interface JournalStatsResponse {
  /** Null when there are no closed trades. Its key is always null. */
  all: JournalGroup | null;
  /** Most trades first. */
  bySetup: JournalGroup[];
  /** A trade with two mistakes counts in both. */
  byMistake: JournalGroup[];
  /** By opening time. */
  byWeekday: JournalGroup[];
  byHour: JournalGroup[];
}

// GET and POST /api/alerts. Turning on needs PRO, turning off never does.

export interface AlertSettings {
  signalEmails: boolean;
  /** Language of the emails. */
  locale: Locale;
}

export interface AlertSettingsResponse extends AlertSettings {
  /** False without PRO: nothing is sent, even if signalEmails is still true from before. */
  available: boolean;
}

// GET and POST /api/risk-settings. Saving needs PRO. Sending null removes them and never needs PRO.

export interface RiskSettings {
  /** Rupees. */
  accountSize: number;
  /** Share of the account risked on one trade. */
  riskPerTrade: number;
  /** Entry and exit together. */
  feesRate: number;
  /** 1 means none. */
  leverage: number;
}

export interface RiskSettingsRequest {
  settings: RiskSettings | null;
}

export interface RiskSettingsResponse {
  available: boolean;
  /** Null without PRO, or when nothing is saved. */
  settings: RiskSettings | null;
}

// Trade breakdowns: the owner's lesson from a finished signal. 404 while the signals switch is off.
// GET /api/breakdowns?cursor
// GET /api/breakdowns/[signalId]

interface BreakdownBase {
  signalId: string;
  /** About an example signal. Always show a visible "Example" label. */
  example: boolean;
  coin: string;
  direction: SignalDirection;
  timeframe: CandleInterval;
  pattern: string | null;
  title: string;
  publishedAt: string;
}

export interface LockedBreakdown extends BreakdownBase {
  locked: true;
}

export interface FullBreakdown extends BreakdownBase {
  locked: false;
  signal: FullSignal;
  /** Plain text. Keep the line breaks. */
  plan: string;
  whatHappened: string;
  takeaway: string;
  /** Slug of a lesson that explains it, or null. */
  lessonSlug: string | null;
  updatedAt: string;
}

export type Breakdown = LockedBreakdown | FullBreakdown;

export interface BreakdownsResponse {
  /** Latest first, 20 at a time. The latest one is open to everyone, the rest need PRO. */
  breakdowns: Breakdown[];
  nextCursor: string | null;
}

export interface BreakdownResponse {
  breakdown: Breakdown;
}
