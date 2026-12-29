import type { ApiError, CandleInterval } from "./api";
import type { SignalDirection } from "./signals";

/*
 * Paper trading: virtual money only. Nothing here can reach an exchange account.
 *
 * Money is virtual USDT. Money, prices and amounts of coin are decimal strings, so nothing is lost to rounding.
 * Every route needs a signed-in person (401 otherwise). Guests use the same engine inside the browser.
 * Every change answers with the whole account, so a website or an app can simply replace what it shows.
 *
 * GET    /api/paper                     the account, brought up to date with the market first
 * PUT    /api/paper/trades/[id]         open or place a trade. The caller makes the id with crypto.randomUUID(),
 *                                       so a double tap or a retry opens one trade
 * PATCH  /api/paper/trades/[id]         move the stop, the targets or the price of a waiting order
 * POST   /api/paper/trades/[id]/close   close all or part of it at the market price
 * DELETE /api/paper/trades/[id]         cancel an order that has not been filled
 * POST   /api/paper/close-all           close every open position and cancel every waiting order
 * POST   /api/paper/reset               start again with the first balance. Deletes every paper trade
 * POST   /api/paper/import              bring a guest account over, once
 * GET    /api/paper/history?cursor      finished trades, latest first
 *
 * The server decides every price. A price or result sent by the caller is never used.
 */

/** limit: at this price or better. stop: when the price breaks through this level. */
export type PaperOrderType = "market" | "limit" | "stop";
/** pending: order waiting. open: position running. */
export type PaperStatus = "pending" | "open" | "closed" | "cancelled";
export type PaperFillKind = "entry" | "target" | "stop" | "liquidation" | "manual";

export interface PaperTargetInput {
  price: string;
  /** Percent of the position closed here. All targets together make 100. */
  share: number;
}

export interface PaperTarget extends PaperTargetInput {
  hitAt: string | null;
}

export interface PaperOrderInput {
  /** For example "BTCUSDT". */
  symbol: string;
  side: SignalDirection;
  type: PaperOrderType;
  /** Limit or stop price. Null for a market order. */
  price: string | null;
  /** Money set aside for the trade. Position size is this times the leverage. */
  margin: string;
  /** Whole number, 1 to 20. */
  leverage: number;
  stop: string | null;
  /** Up to three, nearest first. */
  targets: PaperTargetInput[];
  /** After target 1 the stop moves to the entry price, after target 2 to target 1. The signals on this site do the same. */
  trail: boolean;
  /** The signal being practised, if any. */
  signalId: string | null;
  /** Name of the setup, for example "bull-flag". */
  setup: string | null;
}

export interface PaperFill {
  /** 1 is the first fill of the trade. */
  number: number;
  kind: PaperFillKind;
  /** When it happened in the market. */
  at: string;
  price: string;
  qty: string;
  fee: string;
  /** Profit or loss of this part, before its fee. "0" for the entry. */
  pnl: string;
  /** 1, 2 or 3 for a target. */
  target: number | null;
  /** Smallest candle that showed it, or "live" for a price at the moment of a tap. */
  seenOn: "1h" | "1m" | "1s" | "live";
  /** Stop and target were touched so close together that nobody can tell which came first. The stop was counted. */
  unclear: boolean;
  /** Set when a person closed it: sending the same id again changes nothing. */
  actionId: string | null;
}

export interface PaperTrade {
  id: string;
  symbol: string;
  side: SignalDirection;
  type: PaperOrderType;
  status: PaperStatus;
  /** Order price, null for a market order. */
  price: string | null;
  leverage: number;
  /** While pending: money asked for. After that: money still set aside. */
  margin: string;
  /** Money set aside when it opened. "0" until then. */
  startMargin: string;
  trail: boolean;
  stop: string | null;
  /** The stop when the trade opened, for measuring risk. */
  firstStop: string | null;
  targets: PaperTarget[];
  /** Coins bought or sold when it opened. "0" until then. */
  qty: string;
  /** Coins still open. */
  remaining: string;
  entry: string | null;
  /** Price that ends the trade by force. Null when it cannot happen. */
  liquidation: string | null;
  /** Profit or loss so far after every fee, including the entry fee. */
  realised: string;
  fees: string;
  createdAt: string;
  openedAt: string | null;
  /** When it finished or was cancelled. */
  closedAt: string | null;
  /** Everything before this moment has been compared with the market. Unix milliseconds. */
  checkedUntil: number;
  signalId: string | null;
  setup: string | null;
  /** Brought over from a guest account. The server worked every price out again. */
  imported: boolean;
  fills: PaperFill[];
}

export interface PaperStats {
  /** Finished trades. Cancelled orders do not count. */
  closed: number;
  wins: number;
  losses: number;
  liquidations: number;
  /** After fees. */
  totalResult: string;
  totalFees: string;
  averageWin: string | null;
  averageLoss: string | null;
  best: string | null;
  worst: string | null;
  /** Average result divided by the risk to the first stop. Only trades that had a stop. */
  averageR: number | null;
  /** Largest fall from a high in the balance, as a fraction of that high. */
  largestFall: number;
}

export interface PaperCurvePoint {
  at: string;
  /** Balance of finished parts after fees. Open profit is not in it. */
  balance: string;
}

export interface PaperAccount {
  startBalance: string;
  /** Start balance plus every finished profit and loss, after fees. */
  balance: string;
  /** What a new trade can use: balance minus money set aside. */
  available: string;
  startedAt: string;
  /** Pending and open, newest first. */
  active: PaperTrade[];
  /** The latest 50 finished or cancelled. */
  recent: PaperTrade[];
  stats: PaperStats;
  /** Oldest first, at most 400 points. */
  curve: PaperCurvePoint[];
}

export interface PaperResponse {
  account: PaperAccount;
  /** False when the market data did not answer: trades below may be behind. */
  upToDate: boolean;
  /** Server clock, Unix milliseconds. */
  now: number;
  /** True once a guest account was brought over. */
  guestImported: boolean;
  /** Ids from `recent` that are already in the journal. Do not send them again: it would replace the person's notes. */
  inJournal: string[];
}

/** Body of a refused order or change. `problem` has a sentence for people in lib/paper/words.ts. */
export interface PaperError extends ApiError {
  problem?: string;
}

export interface PaperEditRequest {
  /** Only for an order that is still waiting. */
  price?: string;
  stop?: string | null;
  /** Targets not reached yet. Replaces them all. Shares are measured against each other. */
  targets?: PaperTargetInput[];
  trail?: boolean;
}

export interface PaperCloseRequest {
  /** Made with crypto.randomUUID(), one per tap. */
  actionId: string;
  /** Whole percent of what is still open, 1 to 100. */
  percent: number;
}

export interface PaperCloseAllRequest {
  actionId: string;
}

export interface PaperResetRequest {
  confirm: true;
}

export type PaperGuestAction =
  | ({ kind: "edit"; at: number } & PaperEditRequest)
  | { kind: "close"; at: number; actionId: string; percent: number }
  | { kind: "cancel"; at: number };

/** What a guest did and when. No prices they got and no results: the server works those out from its own candles. */
export interface PaperGuestTrade {
  id: string;
  order: PaperOrderInput;
  /** Unix milliseconds. */
  at: number;
  actions: PaperGuestAction[];
}

export interface PaperImportRequest {
  /** At most 60, oldest first. */
  trades: PaperGuestTrade[];
}

export interface PaperImportResponse extends PaperResponse {
  imported: number;
  /** Could not be repeated with real past prices, or did not fit the balance. */
  skipped: number;
}

export interface PaperHistoryResponse {
  trades: PaperTrade[];
  nextCursor: string | null;
}

/** Part of the account export. */
export interface PaperExport {
  startBalance: string;
  startedAt: string;
  trades: PaperTrade[];
}

/** Candle sizes of the live chart. Wider than the ones the site stores. */
export type LiveInterval = "1m" | "5m" | CandleInterval;

// GET /api/paper/replay?symbol=BTCUSDT&day=2026-03-04   Market replay, PRO only (403 PRO_REQUIRED, 401 for a visitor).
// Without more: the two days before that day, in one-minute candles. Then the day itself, piece by piece:
//   &until=<ms>              everything before that moment, to go on after a reload
//   &after=<ms>&until=<ms>   only the candles in between: ask for the next one when the person does
// So later candles are not in the browser before they are asked for. Nothing is saved.

/** Open time in Unix milliseconds, open, high, low, close, volume. */
export type ReplayCandle = [number, number, number, number, number, number];

export interface ReplayResponse {
  symbol: string;
  /** Exchange days run from 00:00 to 24:00 UTC. */
  day: string;
  /** Unix milliseconds. Candles before `from` are what a trader would have seen that morning. */
  from: number;
  to: number;
  /** `candles` holds everything asked for that opened before this moment. Never later than `to`. */
  until: number;
  /** Oldest first. Minutes without a trade can be missing. */
  candles: ReplayCandle[];
}
