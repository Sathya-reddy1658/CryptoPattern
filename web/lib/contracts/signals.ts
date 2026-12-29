import type { CandleInterval } from "./api";

/*
 * Signals, the main product.
 * Every route here answers 404 with ApiError while the owner's signals switch is off (it is on for local work).
 * Prices are decimal strings: show them as they are, or use Number() for charts.
 * Results are fractions after fees, with no leverage: -0.0215 means -2.15%.
 */

export type SignalDirection = "long" | "short";

/**
 * waiting    entry not reached yet
 * active     entry reached, nothing closed yet
 * tp1, tp2   that target was hit and the rest is still running
 * tp3        all three targets hit. Finished
 * stopped    the first stop was hit. Finished
 * breakeven  TP1 was hit, then the rest closed at the entry price. Finished
 * closed     closed early by the owner, or TP2 was hit and the rest closed at TP1. Finished
 * cancelled  cancelled by the owner, or the entry was not reached in time. Finished, with no result
 */
export type SignalStatus =
  | "waiting"
  | "active"
  | "tp1"
  | "tp2"
  | "tp3"
  | "stopped"
  | "breakeven"
  | "closed"
  | "cancelled";

/** The three tabs. "active" covers active, tp1 and tp2. "closed" covers every finished status. */
export type SignalTab = "waiting" | "active" | "closed";

export type SignalEventKind =
  | "created"
  | "entry"
  | "tp1"
  | "tp2"
  | "tp3"
  | "stopped"
  | "breakeven"
  /** The rest closed at TP1 after TP2 was hit. */
  | "trailing_stop"
  | "closed_early"
  | "cancelled"
  | "expired"
  | "note";

export interface SignalEvent {
  kind: SignalEventKind;
  /** When it happened in the market. For "created" and "note", when it was written. */
  at: string;
  /** When the server wrote it to the log. Can be later than `at` if tracking was catching up. */
  recordedAt: string;
  /** Price it happened at. Null for created, cancelled, expired and note. */
  price: string | null;
  /** Share of the position closed by this event: 0.5, 0.25 and so on. 0 when nothing was closed. */
  closedShare: number;
  /** The owner's reason (closed_early, cancelled) or note. Otherwise null. */
  text: string | null;
  /**
   * True when a target and the stop were touched so close together that even the smallest candles could not
   * show which came first. The stop was counted.
   */
  unclear: boolean;
  /** Position and hashes in the append-only log. */
  sequence: number;
  previousHash: string | null;
  hash: string;
}

interface SignalBase {
  id: string;
  /** Made by the sample data command, not a real call. Always show a visible "Example" label. */
  example: boolean;
  /** For example "BTCUSDT". */
  symbol: string;
  /** For example "BTC". */
  coin: string;
  direction: SignalDirection;
  timeframe: CandleInterval;
  /** Slug of a page in content/<locale>/patterns, or null. */
  pattern: string | null;
  status: SignalStatus;
  createdAt: string;
}

/** An open signal this visitor may not see in full. The hidden values are not in the response at all. */
export interface LockedSignal extends SignalBase {
  locked: true;
}

export interface FullSignal extends SignalBase {
  locked: false;
  entry: string;
  /** The first stop. It never changes: see currentStop. */
  stop: string;
  targets: [string, string, string];
  reason: string;
  /** A waiting signal ends by itself at this time. */
  expiresAt: string;
  /** Live price when it was posted, fetched by the server. Null if the exchange did not answer. */
  marketPriceAtPost: string | null;
  /** Where the stop is now: the first stop, then the entry after TP1, then TP1 after TP2. Null when finished. */
  currentStop: string | null;
  /** Null until the entry is reached. Can differ slightly from `entry` if the price jumped past it. */
  filledAt: string | null;
  fillPrice: string | null;
  /** When it finished, in market time. Null while open. */
  closedAt: string | null;
  /** Null while open, and for cancelled signals. */
  resultAfterFees: number | null;
  /** Fees for entry and exit together, as a fraction. */
  feesRate: number;
  /** Oldest first. The first is always "created". */
  events: SignalEvent[];
}

export type Signal = LockedSignal | FullSignal;

// GET /api/signals?status&symbol&direction&cursor

export interface SignalsQuery {
  /** Leave out for all. */
  status?: SignalTab;
  symbol?: string;
  direction?: SignalDirection;
  /** `nextCursor` of the page before. */
  cursor?: string;
}

export interface SignalsResponse {
  /** Newest first, 20 at a time. */
  signals: Signal[];
  /** Null on the last page. */
  nextCursor: string | null;
  /** How many match each tab, with the symbol and direction filters applied. */
  counts: Record<SignalTab, number>;
  /** When the tracker last compared open signals with the market. Null if never. */
  checkedAt: string | null;
}

// GET /api/signals/[id]

export interface SignalResponse {
  signal: Signal;
  checkedAt: string | null;
}

// GET /api/results?range=30|90|all

export type ResultsRange = "30" | "90" | "all";

export interface ResultsTotals {
  /** Finished trades whose entry was reached: wins + losses + breakeven. */
  count: number;
  wins: number;
  losses: number;
  breakeven: number;
  /** Never entered: cancelled or not reached in time. Not part of count. Say so on the page. */
  cancelled: number;
  /** Still waiting or running, so not in these results yet. Always the number today, whatever the range. */
  stillOpen: number;
  /** wins / count. Null when count is 0, like every rate and average below. */
  winRate: number | null;
  averageWin: number | null;
  averageLoss: number | null;
  /** Average result per trade. */
  averageResult: number | null;
  /** Every result added up, as if each trade used the same amount of money. Not compounded. */
  totalResult: number;
}

/** How results are worked out. Show this next to the numbers. */
export interface ResultsMethod {
  /** Share closed at TP1, TP2 and TP3. */
  split: [number, number, number];
  feesRate: number;
  /** A result smaller than this either way counts as breakeven. */
  breakevenBand: number;
  leverage: 1;
  /** Plain-English rules, one per line. */
  rules: string[];
}

export interface ResultsResponse {
  range: ResultsRange;
  /** Start of the period by closing time, or null for all time. */
  from: string | null;
  totals: ResultsTotals;
  method: ResultsMethod;
  /** Every finished signal in the period, cancelled ones included, latest finished first. */
  trades: FullSignal[];
  /** True if any trade is an example. Label the whole page. */
  containsExamples: boolean;
  checkedAt: string | null;
}
