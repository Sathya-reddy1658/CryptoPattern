import type { FullSignal, PaperOrderInput, PaperOrderType, SignalDirection } from "@/lib/contracts";
import { readNumber } from "@/lib/ui/money";
import { plain } from "./decimal";
import { checkOrder, largestMargin, liquidationPrice, PaperProblem, slipped, type Problem } from "./engine";
import { MAKER_FEE, MAX_LEVERAGE, TAKER_FEE } from "./rules";

/*
 * What the order panel and the lines on the chart share: a trade being planned, and what it would mean.
 * Shown to the person only. The engine works everything out again when the order is placed.
 */

/** usdt: money set aside. percent: the same as a share of free money. risk: the most the stop may cost, as a share of the balance. */
export type Sizing = "usdt" | "percent" | "risk";

/** Exactly what stands in the boxes. */
export interface Draft {
  symbol: string;
  side: SignalDirection;
  type: PaperOrderType;
  price: string;
  sizing: Sizing;
  amount: string;
  leverage: number;
  /** Empty: none. */
  stop: string;
  targets: string[];
  trail: boolean;
  signalId: string | null;
  setup: string | null;
}

/** Decimals people expect at this price. */
export const priceDigits = (price: number) => (price >= 100 ? 2 : price >= 1 ? 4 : 6);
export const priceText = (price: number) => plain(Number(price.toFixed(priceDigits(price))));

/** Half at the first target, then a quarter each. The signals on this site do the same. */
export const SHARES: Record<number, number[]> = { 0: [], 1: [100], 2: [50, 50], 3: [50, 25, 25] };

export type PlanProblem = Problem | "amount-missing" | "risk-needs-stop" | "bad-number" | "no-price";

export interface Plan {
  entry: number | null;
  /** Money set aside, two decimals. */
  margin: string;
  /** Position value: margin × leverage. */
  value: number;
  qty: number;
  entryFee: number;
  liquidation: number | null;
  /** Lost if the stop is hit, with fees and slippage. Null without a stop. */
  risk: number | null;
  /** The same as a share of the balance. */
  riskShare: number | null;
  /** Made if every target is hit, after fees. Null without targets. */
  reward: number | null;
  /** Result at each target if everything closed there. */
  atTarget: number[];
  /** Reward divided by risk. */
  ratio: number | null;
  /** The size asked for did not fit in the free money, so it is smaller. */
  capped: boolean;
  problem: PlanProblem | null;
}

const cents = (n: number) => Math.floor(n * 100 + 1e-6) / 100;

/** Result per unit of position value for leaving at `exit`, after fees. */
function gain(side: SignalDirection, entry: number, exit: number, entryFee: number, exitFee: number) {
  return ((exit - entry) / entry) * (side === "long" ? 1 : -1) - entryFee - exitFee * (exit / entry);
}

export function planOf(d: Draft, market: number | null, money: { balance: string; available: string }): Plan {
  const none: Plan = { entry: null, margin: "0", value: 0, qty: 0, entryFee: 0, liquidation: null, risk: null, riskShare: null, reward: null, atTarget: [], ratio: null, capped: false, problem: null };
  if (market === null) return { ...none, problem: "no-price" };
  const typed = d.type === "market" ? market : readNumber(d.price);
  const stop = d.stop === "" ? null : readNumber(d.stop);
  const targets = d.targets.map(readNumber);
  if (d.type !== "market" && d.price.trim() === "") return { ...none, problem: "price-missing" };
  if (![typed, stop ?? 1, ...targets].every((n) => n > 0)) return { ...none, problem: "bad-number" };

  const now = plain(market);
  // A limit order the market already offers fills at the market.
  const atMarket = d.type === "market" || (d.type === "limit" && (d.side === "long" ? typed >= market : typed <= market));
  const entry = atMarket || d.type === "stop" ? Number(slipped(atMarket ? now : plain(typed), d.side === "long")) : typed;
  const [taker, maker] = [Number(TAKER_FEE), Number(MAKER_FEE)];
  const inFee = atMarket || d.type === "stop" ? taker : maker;
  const stopOut = stop === null ? null : Number(slipped(plain(stop), d.side === "short"));
  const lossRate = stopOut === null ? null : -gain(d.side, entry, stopOut, inFee, taker);

  const most = Number(largestMargin(money.available, d.leverage));
  const amount = readNumber(d.amount);
  let wanted = NaN;
  if (d.sizing === "usdt") wanted = amount;
  else if (d.sizing === "percent") wanted = (Number(money.available) * amount) / 100;
  else if (lossRate !== null && lossRate > 0) wanted = (Number(money.balance) * amount) / 100 / lossRate / d.leverage;
  const capped = d.sizing !== "usdt" && wanted > most;
  const margin = Number.isFinite(wanted) ? cents(capped ? most : wanted) : 0;
  const value = margin * d.leverage;
  const liquidation = liquidationPrice(plain(entry), d.leverage, d.side);

  const risk = lossRate === null ? null : Math.min(value * lossRate, margin + value * inFee);
  const atTarget = targets.map((t) => value * gain(d.side, entry, t, inFee, maker));
  const reward = targets.length ? atTarget.reduce((sum, r, i) => sum + (r * SHARES[targets.length][i]) / 100, 0) : null;
  const plan: Plan = {
    entry,
    margin: plain(margin),
    value,
    qty: value / entry,
    entryFee: value * inFee,
    liquidation: liquidation === null ? null : Number(liquidation),
    risk,
    riskShare: risk === null ? null : risk / Number(money.balance),
    reward,
    atTarget,
    ratio: risk && reward !== null && risk > 0 ? reward / risk : null,
    capped,
    problem: null,
  };
  if (d.sizing === "risk" && stop === null) return { ...plan, problem: "risk-needs-stop" };
  try {
    checkOrder({ ...orderOf(d, plan), margin: margin > 0 ? plan.margin : "1000" }, now);
  } catch (error) {
    if (!(error instanceof PaperProblem)) throw error;
    return { ...plan, problem: error.problem };
  }
  if (!(margin > 0)) return { ...plan, problem: "amount-missing" };
  if (value < 10) return { ...plan, problem: "too-small" };
  if (margin > most) return { ...plan, problem: "balance" };
  return plan;
}

const clean = (text: string) => plain(Number(readNumber(text).toFixed(8)));

export const orderOf = (d: Draft, plan: Plan): PaperOrderInput => ({
  symbol: d.symbol,
  side: d.side,
  type: d.type,
  price: d.type === "market" ? null : clean(d.price),
  margin: plan.margin,
  leverage: d.leverage,
  stop: d.stop === "" ? null : clean(d.stop),
  targets: d.targets.map((t, i) => ({ price: clean(t), share: SHARES[d.targets.length][i] })),
  trail: d.trail && d.targets.length > 1 && d.stop !== "",
  signalId: d.signalId,
  setup: d.setup,
});

/** A first place for the stop or the next target. The person then drags it. `swing` is how far the price usually moves. */
export function suggest(d: Draft, kind: "stop" | "target", market: number, swing: number): string {
  const entry = d.type === "market" || !(readNumber(d.price) > 0) ? market : readNumber(d.price);
  const sign = d.side === "long" ? 1 : -1;
  // Always inside the liquidation price, so the first suggestion is never refused.
  const room = Math.min(Math.max(swing / entry, 0.004), 0.1, 0.6 / d.leverage) * entry;
  if (kind === "stop") return priceText(entry - sign * room);
  const stop = readNumber(d.stop);
  const risk = stop > 0 && (entry - stop) * sign > 0 ? Math.abs(entry - stop) : room;
  const last = d.targets.length ? readNumber(d.targets[d.targets.length - 1]) : NaN;
  const from = last > 0 ? last : entry + sign * risk;
  return priceText(Math.max(from + sign * risk, entry * 0.02));
}

/** Where a waiting order starts: a limit a little better than now, a stop order a little beyond. */
export function firstPrice(type: PaperOrderType, side: SignalDirection, market: number, swing: number): string {
  const away = Math.min(Math.max(swing, market * 0.003), market * 0.05) * ((type === "limit") === (side === "long") ? -1 : 1);
  return priceText(market + away);
}

/** Another side or another kind of order. Stop and targets keep their distance to the entry. */
export function reshaped(d: Draft, next: { side?: SignalDirection; type?: PaperOrderType }, market: number, swing: number): Draft {
  const [side, type] = [next.side ?? d.side, next.type ?? d.type];
  if (side === d.side && type === d.type) return d;
  const price = type === "market" ? "" : firstPrice(type, side, market, swing);
  const from = d.type === "market" || !(readNumber(d.price) > 0) ? market : readNumber(d.price);
  const to = type === "market" ? market : Number(price);
  const way = side === d.side ? 1 : -1;
  const shift = (text: string) => {
    const at = to + way * (readNumber(text) - from);
    return at > 0 ? priceText(at) : "";
  };
  return { ...d, side, type, price, stop: d.stop && shift(d.stop), targets: d.targets.map(shift).filter(Boolean), ...(side !== d.side && { signalId: null, setup: null }) };
}

/** Which order waits for `entry`: a better price than now is a limit, a worse one a stop order. */
export const orderType = (side: SignalDirection, entry: number, market: number): PaperOrderType =>
  Math.abs(entry / market - 1) < 0.0005 ? "market" : (side === "long") === entry < market ? "limit" : "stop";

/** An unlocked signal, ready to practise. */
export function draftFromSignal(s: FullSignal, market: number, base: Draft): Draft {
  const entry = Number(s.entry);
  const type = orderType(s.direction, entry, market);
  const width = Math.abs(entry - Number(s.stop)) / entry;
  // Low enough that the signal's own stop comes before liquidation.
  const safe = Math.max(1, Math.min(MAX_LEVERAGE, Math.floor(1 / (width + 0.01))));
  return {
    ...base,
    symbol: s.symbol,
    side: s.direction,
    type,
    price: s.entry,
    sizing: "risk",
    amount: base.sizing === "risk" ? base.amount : "1",
    leverage: Math.min(base.leverage, safe),
    stop: s.currentStop ?? s.stop,
    targets: [...s.targets],
    trail: true,
    signalId: s.id,
    setup: s.pattern,
  };
}
