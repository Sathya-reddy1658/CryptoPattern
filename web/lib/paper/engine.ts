import type {
  Candle,
  PaperEditRequest,
  PaperFill,
  PaperFillKind,
  PaperOrderInput,
  PaperTarget,
  PaperTargetInput,
  PaperTrade,
} from "@/lib/contracts";
import { dec, div, max, mul, ONE, plain, round, text, ZERO, type Rounding } from "./decimal";
import { MAINTENANCE, MAKER_FEE, MAX_LEVERAGE, MIN_POSITION, SLIPPAGE, TAKER_FEE } from "./rules";

/*
 * The paper trading engine. The browser runs it for guests and the server runs it for accounts.
 * It only calculates: reading prices and saving happen elsewhere.
 *
 * Every trade has its own money set aside ("isolated margin"), so trades never affect each other and a trade can never
 * lose more than that money plus its entry fee.
 *
 * Trades are followed the same way as the signals in server/signals/engine.ts: hour candles first, then the minutes and
 * seconds inside whenever a price that matters was touched. The answer depends only on past candles, never on when or
 * how often this runs. That is why closing the site for days changes nothing.
 *
 * Left out on purpose: funding payments, taxes, and the effect of a large order on the market.
 */

export type Step = "1h" | "1m" | "1s";

export interface CandleSource {
  /** Every finished candle that opens in [from, to), oldest first. */
  range(interval: Step, from: number, to: number): Promise<Candle[]>;
  /** The first candle that opens at or after `from`, or null if there is none yet. */
  next(interval: Step, from: number): Promise<Candle | null>;
}

const LEVELS = [
  { interval: "1h", step: 3_600_000 },
  { interval: "1m", step: 60_000 },
  { interval: "1s", step: 1_000 },
] as const;
const FINEST = LEVELS.length - 1;

/** Why an order or a change was refused. The page has a sentence for each in both languages. */
export type Problem =
  | "price-missing"
  | "price-far"
  | "stop-order-side"
  | "stop-side"
  | "stop-behind-liquidation"
  | "target-side"
  | "target-order"
  | "target-shares"
  | "too-small"
  | "leverage"
  | "balance"
  | "not-waiting"
  | "not-open";

export class PaperProblem extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
  }
}
const refuse = (problem: Problem): never => {
  throw new PaperProblem(problem);
};

const signOf = (side: PaperTrade["side"]) => (side === "long" ? 1 : -1);
const isoOf = (at: number) => new Date(at).toISOString();
const nextSecond = (at: number) => Math.ceil(at / 1000) * 1000;

/** Prices are rounded about as finely as exchanges quote them. */
const priceStep = (price: bigint) => (price >= BigInt(100) * ONE ? 2 : price >= ONE ? 4 : 6);
const roundPrice = (price: bigint, rounding: Rounding) => round(price, priceStep(price), rounding);

/** A market fill: a little worse than the last price. `buying` is true when coins are bought. */
export function slipped(price: string, buying: boolean): string {
  const slip = dec(SLIPPAGE);
  const moved = mul(dec(price), buying ? ONE + slip : ONE - slip, buying ? "ceil" : "floor");
  return text(roundPrice(moved, buying ? "ceil" : "floor"));
}

/** entry × (1 − 1/leverage + 0.5%) for a long, entry × (1 + 1/leverage − 0.5%) for a short. Null when it cannot happen. */
export function liquidationPrice(entry: string, leverage: number, side: PaperTrade["side"]): string | null {
  if (side === "long" && leverage <= 1) return null;
  const part = div(ONE, BigInt(leverage) * ONE) - dec(MAINTENANCE);
  // Rounded towards the entry, so it is never shown further away than it is.
  return side === "long"
    ? text(roundPrice(mul(dec(entry), ONE - part, "ceil"), "ceil"))
    : text(roundPrice(mul(dec(entry), ONE + part), "floor"));
}

/** Money an order holds back: its margin and the largest entry fee it could have. */
export const reserveFor = (margin: string, leverage: number): bigint =>
  dec(margin) + mul(dec(margin) * BigInt(leverage), dec(TAKER_FEE), "ceil");

/** The largest margin that fits in this much free money. */
export const largestMargin = (available: string, leverage: number): string => {
  const most = round(div(dec(available), ONE + BigInt(leverage) * dec(TAKER_FEE)), 2);
  return text(max(most, ZERO));
};

/* ---------- Checks ---------- */

/** Stop and targets around a price: the entry of an order, or the market price for a running trade. */
export function checkExits(
  side: PaperTrade["side"],
  around: string,
  liquidation: string | null,
  stop: string | null,
  targets: PaperTargetInput[],
) {
  const sign = signOf(side);
  const beyond = (a: string, b: string) => (sign > 0 ? dec(a) > dec(b) : dec(a) < dec(b));
  if (stop !== null) {
    if (!beyond(around, stop)) refuse("stop-side");
    if (liquidation !== null && !beyond(stop, liquidation)) refuse("stop-behind-liquidation");
  }
  targets.forEach((t, i) => {
    if (!beyond(t.price, around)) refuse("target-side");
    if (i > 0 && !beyond(t.price, targets[i - 1].price)) refuse("target-order");
  });
  if (targets.length > 0 && targets.reduce((total, t) => total + t.share, 0) !== 100) refuse("target-shares");
}

/** Throws a PaperProblem if the order makes no sense at this market price. */
export function checkOrder(order: PaperOrderInput, market: string) {
  const { side, type, price, leverage } = order;
  if (!Number.isInteger(leverage) || leverage < 1 || leverage > MAX_LEVERAGE) refuse("leverage");
  if (type !== "market" && price === null) refuse("price-missing");
  if (price !== null && type !== "market") {
    const ratio = Number(price) / Number(market);
    if (!(ratio >= 0.1 && ratio <= 10)) refuse("price-far");
    if (type === "stop" && (side === "long" ? dec(price) <= dec(market) : dec(price) >= dec(market))) refuse("stop-order-side");
  }
  if (dec(order.margin) * BigInt(leverage) < dec(MIN_POSITION)) refuse("too-small");
  const entry = fillsNow(order, market) ? slipped(market, side === "long") : price!;
  checkExits(side, entry, liquidationPrice(entry, leverage, side), order.stop, order.targets);
}

/** A limit order at a price the market already offers fills at once, like a market order. */
const fillsNow = (order: PaperOrderInput, market: string) =>
  order.type === "market" ||
  (order.type === "limit" && (order.side === "long" ? dec(order.price!) >= dec(market) : dec(order.price!) <= dec(market)));

/* ---------- Changes ---------- */

const NO_FILL = { target: null, seenOn: "live", unclear: false, actionId: null } as const;

function enter(trade: PaperTrade, price: string, at: number, feeRate: string, seenOn: PaperFill["seenOn"]): PaperTrade {
  const cost = dec(price);
  // The money is fixed and the number of coins follows the price, so a fill can never need more than was held back.
  const qty = round(div(dec(trade.margin) * BigInt(trade.leverage), cost), 8);
  if (qty <= ZERO) refuse("too-small");
  const value = mul(qty, cost, "ceil");
  const margin = round(value / BigInt(trade.leverage), 8, "ceil");
  const fee = round(mul(value, dec(feeRate), "ceil"), 8, "ceil");
  return {
    ...trade,
    status: "open",
    margin: text(margin),
    startMargin: text(margin),
    qty: text(qty),
    remaining: text(qty),
    entry: price,
    firstStop: trade.stop,
    liquidation: liquidationPrice(price, trade.leverage, trade.side),
    realised: text(-fee),
    fees: text(fee),
    openedAt: isoOf(at),
    checkedUntil: Math.max(trade.checkedUntil, nextSecond(at)),
    fills: [{ ...NO_FILL, number: 1, kind: "entry", at: isoOf(at), price, qty: text(qty), fee: text(fee), pnl: "0", seenOn }],
  };
}

interface Exit extends Partial<Pick<PaperFill, "target" | "seenOn" | "unclear" | "actionId">> {
  kind: Exclude<PaperFillKind, "entry">;
  qty: bigint;
  price: string;
  at: number;
  feeRate: string;
}

function leave(trade: PaperTrade, { kind, qty, price, at, feeRate, ...rest }: Exit): PaperTrade {
  const [open, margin, entry] = [dec(trade.remaining), dec(trade.margin), dec(trade.entry!)];
  const all = qty >= open;
  if (all) qty = open;
  const part = all ? margin : round(div(mul(margin, qty), open), 8);
  const move = trade.side === "long" ? dec(price) - entry : entry - dec(price);
  let pnl = round(mul(qty, move), 8);
  let fee = round(mul(mul(qty, dec(price), "ceil"), dec(feeRate), "ceil"), 8, "ceil");
  // Liquidation takes all the money set aside. Nothing can ever take more than that.
  if (kind === "liquidation" || pnl - fee < -part) [pnl, fee] = [-part, ZERO];
  const fill: PaperFill = {
    ...NO_FILL,
    ...rest,
    number: trade.fills.length + 1,
    kind,
    at: isoOf(at),
    price,
    qty: text(qty),
    fee: text(fee),
    pnl: text(pnl),
  };
  return {
    ...trade,
    status: all ? "closed" : "open",
    remaining: text(open - qty),
    margin: text(margin - part),
    realised: text(dec(trade.realised) + pnl - fee),
    fees: text(dec(trade.fees) + fee),
    closedAt: all ? isoOf(at) : null,
    fills: [...trade.fills, fill],
  };
}

export interface Now {
  /** Last traded price. */
  market: string;
  at: number;
}

/** Places an order. A market order is filled at once. Checking the balance is the caller's job. */
export function placeTrade(id: string, order: PaperOrderInput, now: Now): PaperTrade {
  checkOrder(order, now.market);
  const trade: PaperTrade = {
    id,
    symbol: order.symbol,
    side: order.side,
    type: order.type,
    status: "pending",
    price: order.type === "market" ? null : order.price,
    leverage: order.leverage,
    margin: order.margin,
    startMargin: "0",
    trail: order.trail,
    stop: order.stop,
    firstStop: order.stop,
    targets: order.targets.map((t) => ({ ...t, hitAt: null })),
    qty: "0",
    remaining: "0",
    entry: null,
    liquidation: null,
    realised: "0",
    fees: "0",
    createdAt: isoOf(now.at),
    openedAt: null,
    closedAt: null,
    checkedUntil: nextSecond(now.at),
    signalId: order.signalId,
    setup: order.setup,
    imported: false,
    fills: [],
  };
  return fillsNow(order, now.market) ? enter(trade, slipped(now.market, order.side === "long"), now.at, TAKER_FEE, "live") : trade;
}

/** Changes count from this moment: the new stop is never compared with prices from before it existed. */
export function editTrade(trade: PaperTrade, edit: PaperEditRequest, now: Now): PaperTrade {
  const stop = edit.stop === undefined ? trade.stop : edit.stop;
  const hit = trade.targets.filter((t) => t.hitAt !== null);
  const ahead: PaperTarget[] = edit.targets?.map((t) => ({ ...t, hitAt: null })) ?? trade.targets.filter((t) => t.hitAt === null);
  if (hit.length + ahead.length > 3) refuse("target-shares");
  const next = { ...trade, stop, targets: [...hit, ...ahead], trail: edit.trail ?? trade.trail, checkedUntil: Math.max(trade.checkedUntil, nextSecond(now.at)) };
  if (trade.status === "pending") {
    const price = edit.price ?? trade.price!;
    checkOrder({ ...trade, price, stop, targets: ahead }, now.market);
    const order = { ...trade, price, stop, targets: ahead };
    const moved = { ...next, price, firstStop: stop };
    return fillsNow(order, now.market) ? enter(moved, slipped(now.market, trade.side === "long"), now.at, TAKER_FEE, "live") : moved;
  }
  if (trade.status !== "open") refuse("not-open");
  if (edit.price !== undefined) refuse("not-waiting");
  // Only what was changed is checked: a target can sit just behind a price that is moving fast.
  const total = ahead.reduce((all, t) => all + t.share, 0);
  if (edit.targets && ahead.length > 0 && hit.length === 0 && total !== 100) refuse("target-shares");
  checkExits(
    trade.side,
    now.market,
    trade.liquidation,
    edit.stop === undefined ? null : stop,
    edit.targets ? ahead.map((t, i) => ({ price: t.price, share: i === 0 ? 100 : 0 })) : [],
  );
  return next;
}

export function closeTrade(trade: PaperTrade, percent: number, now: Now, actionId: string): PaperTrade {
  if (trade.fills.some((f) => f.actionId === actionId)) return trade;
  if (trade.status !== "open") refuse("not-open");
  const open = dec(trade.remaining);
  const part = percent >= 100 ? open : round((open * BigInt(percent)) / BigInt(100), 8);
  return leave(trade, {
    kind: "manual",
    // Too small to split: close it all.
    qty: part > ZERO ? part : open,
    price: slipped(now.market, trade.side === "short"),
    at: now.at,
    feeRate: TAKER_FEE,
    actionId,
  });
}

export function cancelTrade(trade: PaperTrade, at: number): PaperTrade {
  if (trade.status === "cancelled") return trade;
  if (trade.status !== "pending") refuse("not-waiting");
  return { ...trade, status: "cancelled", closedAt: isoOf(at) };
}

/* ---------- Following the market ---------- */

export const isActive = (t: PaperTrade) => t.status === "pending" || t.status === "open";

/** The candle's worst and best price for this trade. */
const worst = (c: Candle, sign: number) => (sign > 0 ? c.low : c.high);
const best = (c: Candle, sign: number) => (sign > 0 ? c.high : c.low);
const reachedDown = (price: number, level: string, sign: number) => price * sign <= Number(level) * sign;
const reachedUp = (price: number, level: string, sign: number) => price * sign >= Number(level) * sign;

const entryTouched = (t: PaperTrade, c: Candle, sign: number) =>
  t.type === "limit" ? reachedDown(worst(c, sign), t.price!, sign) : reachedUp(best(c, sign), t.price!, sign);

/** Whichever is met first on the way down: the stop or the liquidation price. */
function floorOf(t: PaperTrade, sign: number): { level: string; kind: "stop" | "liquidation" } | null {
  const { stop, liquidation } = t;
  if (stop !== null && (liquidation === null || Number(stop) * sign > Number(liquidation) * sign)) return { level: stop, kind: "stop" };
  return liquidation === null ? null : { level: liquidation, kind: "liquidation" };
}

const nextTarget = (t: PaperTrade) => t.targets.findIndex((x) => x.hitAt === null);
const targetTouched = (t: PaperTrade, c: Candle, sign: number) => {
  const i = nextTarget(t);
  return i !== -1 && reachedUp(best(c, sign), t.targets[i].price, sign);
};
const floorTouched = (t: PaperTrade, c: Candle, sign: number) => {
  const floor = floorOf(t, sign);
  return floor !== null && reachedDown(worst(c, sign), floor.level, sign);
};

/** True if anything in this candle could change the trade. */
export function touches(t: PaperTrade, c: Candle): boolean {
  const sign = signOf(t.side);
  if (t.status === "pending") return entryTouched(t, c, sign);
  return floorTouched(t, c, sign) || targetTouched(t, c, sign);
}

function hitFloor(t: PaperTrade, c: Candle, sign: number, seenOn: Step, unclear: boolean, useOpen: boolean): PaperTrade {
  const floor = floorOf(t, sign)!;
  const at = c.openTime;
  const qty = dec(t.remaining);
  // After a jump the first price counts, not the planned one. Past the liquidation price the exchange was faster than the stop.
  const jumped = useOpen && c.open * sign < Number(floor.level) * sign;
  const wiped = floor.kind === "liquidation" || (jumped && t.liquidation !== null && reachedDown(c.open, t.liquidation, sign));
  const price = jumped ? plain(c.open) : floor.level;
  if (wiped) return leave(t, { kind: "liquidation", qty, price: jumped ? price : t.liquidation!, at, feeRate: "0", seenOn, unclear });
  return leave(t, { kind: "stop", qty, price: slipped(price, sign < 0), at, feeRate: TAKER_FEE, seenOn, unclear });
}

/** Works out what one candle did, when it cannot be split any further. */
export function applyCandle(trade: PaperTrade, c: Candle, seenOn: Step): PaperTrade {
  const sign = signOf(trade.side);
  let t = trade;
  if (t.status === "pending") {
    if (!entryTouched(t, c, sign)) return t;
    const limit = t.type === "limit";
    // A resting limit order fills at its price. A stop order can only fill at its price or worse.
    const jumped = !limit && c.open * sign > Number(t.price!) * sign;
    const price = limit ? t.price! : slipped(jumped ? plain(c.open) : t.price!, sign > 0);
    t = enter(t, price, c.openTime, limit ? MAKER_FEE : TAKER_FEE, seenOn);
    // For a limit order the stop lies beyond the entry, so reaching it proves both. For a stop order nobody can tell.
    // A target in this same candle may have come before the entry, so it is not counted here.
    return floorTouched(t, c, sign) ? hitFloor(t, c, sign, seenOn, !limit, limit) : t;
  }
  if (t.status !== "open") return t;
  if (floorTouched(t, c, sign)) {
    const openedBeyond = reachedDown(c.open, floorOf(t, sign)!.level, sign);
    return hitFloor(t, c, sign, seenOn, !openedBeyond && targetTouched(t, c, sign), true);
  }
  let hits = 0;
  while (t.status === "open" && targetTouched(t, c, sign)) {
    t = hitTarget(t, c, sign, seenOn);
    hits++;
  }
  // A stop moved by a target counts from the next candle, unless this one already ended beyond it.
  if (hits > 0 && t.status === "open" && floorOf(t, sign) && reachedDown(c.close, floorOf(t, sign)!.level, sign))
    return hitFloor(t, c, sign, seenOn, false, false);
  return t;
}

function hitTarget(t: PaperTrade, c: Candle, sign: number, seenOn: Step): PaperTrade {
  const at = c.openTime;
  const i = nextTarget(t);
  const left = t.targets.slice(i);
  const total = left.reduce((all, x) => all + x.share, 0);
  const open = dec(t.remaining);
  const part = left.length === 1 ? open : round((open * BigInt(left[0].share)) / BigInt(total), 8);
  // Targets are limit orders: they fill at their price with the lower fee. If a jump filled the entry beyond the target,
  // the market is already there, so the part is sold at the market instead.
  const behind = Number(left[0].price) * sign <= Number(t.entry!) * sign;
  const fill = behind
    ? { price: slipped(plain(c.open), sign < 0), feeRate: TAKER_FEE }
    : { price: left[0].price, feeRate: MAKER_FEE };
  const next = leave(t, { kind: "target", target: i + 1, qty: part, at, seenOn, ...fill });
  const targets = t.targets.map((x, n) => (n === i ? { ...x, hitAt: isoOf(at) } : x));
  if (!t.trail || next.status === "closed" || i > 1) return { ...next, targets };
  const safer = i === 0 ? t.entry! : t.targets[0].price;
  const better = t.stop === null || (t.side === "long" ? dec(safer) > dec(t.stop) : dec(safer) < dec(t.stop));
  return { ...next, targets, stop: better ? safer : t.stop };
}

/** Follows a trade to `to`. Stops early where the exchange has no data yet. */
export async function followTrade(start: PaperTrade, to: number, source: CandleSource): Promise<PaperTrade> {
  let trade = start;
  const end = Math.floor(to / 1000) * 1000;
  if (!isActive(trade) || trade.checkedUntil >= end) return trade;

  async function read(list: Candle[], level: number) {
    for (const c of list) {
      if (!isActive(trade)) return;
      if (!touches(trade, c)) continue;
      if (level < FINEST) {
        const inside = await source.range(LEVELS[level + 1].interval, c.openTime, c.openTime + LEVELS[level].step);
        // Use the smaller candles only if they show the whole move. If some are missing, judge the larger one.
        const complete =
          inside.length > 0 && Math.max(...inside.map((i) => i.high)) >= c.high && Math.min(...inside.map((i) => i.low)) <= c.low;
        if (complete) {
          await read(inside, level + 1);
          continue;
        }
      }
      trade = applyCandle(trade, c, LEVELS[level].interval);
    }
  }

  /** Returns how far it got. */
  async function walk(from: number, until: number, level: number): Promise<number> {
    if (from >= until) return until;
    const { interval, step } = LEVELS[level];
    const first = Math.ceil(from / step) * step;
    const last = Math.floor(until / step) * step;
    if (level < FINEST && first >= last) return walk(from, until, level + 1);
    if (level < FINEST) {
      const reached = await walk(from, first, level + 1);
      if (reached < first || !isActive(trade)) return reached;
    }
    const list = await source.range(interval, first, last);
    let covered = list.length > 0 ? list[list.length - 1].openTime + step : first;
    if (covered < last) {
      // Nothing at the end of the range: an outage if later candles exist, otherwise the data is not there yet.
      const later = await source.next(interval, covered);
      if (later && later.openTime < last) throw new Error("The exchange sent an incomplete list of candles");
      if (later) covered = last;
    }
    await read(list, level);
    if (covered < last || !isActive(trade)) return covered;
    return level < FINEST ? walk(last, until, level + 1) : last;
  }

  const reached = await walk(trade.checkedUntil, end, 0);
  return { ...trade, checkedUntil: Math.max(trade.checkedUntil, reached) };
}
