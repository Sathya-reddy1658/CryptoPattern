import type { ReplayCandle, ReplayResponse } from "@/lib/contracts";
import { REPLAY_BEFORE } from "@/lib/paper/rules";
import { HttpError } from "../http";
import { EXCHANGE_MAX_CANDLES, fetchCandles } from "../market/exchange";
import { SYMBOLS, type MarketSymbol } from "../market/symbols";

const MINUTE = 60_000;
const DAY = 86_400_000;
/** An exchange outage can leave holes. With less than this there is nothing to practise on. */
const ENOUGH = 60;
const KEPT_DAYS = 30;

/** Past days never change, so the ones people pick most are kept in memory. */
type Whole = Omit<ReplayResponse, "until">;
const days = new Map<string, Promise<Whole>>();
export const clearReplayDays = () => days.clear();

async function load(symbol: MarketSymbol, day: string, from: number): Promise<Whole> {
  const [first, to] = [from - REPLAY_BEFORE, from + DAY];
  const page = EXCHANGE_MAX_CANDLES * MINUTE;
  const starts = Array.from({ length: Math.ceil((to - first) / page) }, (_, i) => first + i * page);
  const pages = await Promise.all(starts.map((at) => fetchCandles(symbol, "1m", at, Math.min(to, at + page))));
  const candles = pages.flat().map((c): ReplayCandle => [c.openTime, c.open, c.high, c.low, c.close, c.volume]);
  const before = candles.filter(([at]) => at < from).length;
  if (before < ENOUGH || candles.length - before < ENOUGH) throw new HttpError(404, "NOT_FOUND", "There is no full price history for this day.");
  return { symbol, day, from, to, candles };
}

function wholeDay(symbol: MarketSymbol, day: string): Promise<Whole> {
  const from = Date.parse(`${day}T00:00:00Z`);
  // The last minute needs a moment to become final.
  if (from + DAY + MINUTE > Date.now()) throw new HttpError(400, "BAD_REQUEST", "This day is not over yet.");
  if (from - REPLAY_BEFORE < SYMBOLS[symbol]) throw new HttpError(404, "NOT_FOUND", "There is no full price history for this day.");
  const key = `${symbol}|${day}`;
  const known = days.get(key);
  if (known) return known;
  const fresh = load(symbol, day, from);
  days.set(key, fresh);
  if (days.size > KEPT_DAYS) days.delete(days.keys().next().value!);
  fresh.catch(() => days.delete(key));
  return fresh;
}

/**
 * The candles in [after, until). Without `until` only the days before, so nothing of the day itself is given away.
 * Checking for PRO is the route's job.
 */
export async function replayDay(symbol: MarketSymbol, day: string, after = 0, until?: number): Promise<ReplayResponse> {
  const whole = await wholeDay(symbol, day);
  const end = Math.min(whole.to, Math.max(whole.from, until ?? whole.from));
  return { ...whole, until: end, candles: whole.candles.filter(([at]) => at >= after && at < end) };
}
