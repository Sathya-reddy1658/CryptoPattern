import type { Candle, PaperTrade, SignalDirection } from "@/lib/contracts";
import { plain } from "./decimal";
import { slipped } from "./engine";
import { swing } from "./indicators";
import { planOf, priceText, suggest, type Draft, type Plan } from "./plan";
import { MAKER_FEE, MAX_LEVERAGE, SLIPPAGE, TAKER_FEE } from "./rules";

/*
 * The simple order panel asks three things: up or down, where the idea is wrong, and what it may cost.
 * Everything else is worked out here and goes through the same plan and the same engine as the full panel.
 */

/** How much room the stop gets, compared with how far the price usually moves. */
export const ROOM = { near: 0.6, normal: 1, wide: 2 } as const;
export type Room = keyof typeof ROOM;
/** What a trade may make for each 1 it may lose. */
export const AIMS = [1, 2, 3] as const;
export const DEFAULT_AIM = 2;
/** Share of the balance, in percent. */
export const RISKS = ["0.5", "1", "2"] as const;

interface Money {
  balance: string;
  available: string;
}

/** The candles needed before "as much room as usual" means anything. The first live price arrives before the history does. */
const ENOUGH = 10;
/** How far the price usually moves, or 0 while the candles are still on their way. */
export const usualMove = (candles: Candle[]) => (candles.length < ENOUGH ? 0 : swing(candles));

/** A stop at a distance that fits this coin right now. */
export const stopFor = (d: Draft, market: number, swing: number, room: Room) =>
  suggest({ ...d, leverage: 1, stop: "" }, "stop", market, swing * ROOM[room]);

/** The price where a trade makes `aim` times what its stop costs, with every fee counted on both sides. */
export function aimPrice(side: SignalDirection, entry: number, entryFee: number, lossRate: number, aim: number): number {
  const maker = Number(MAKER_FEE);
  const exit = side === "long" ? (1 + entryFee + aim * lossRate) / (1 - maker) : (1 - entryFee - aim * lossRate) / (1 + maker);
  return entry * Math.max(0.02, exit);
}

/**
 * The lowest leverage that leaves more than half of the free money free. It always stays low enough that the stop comes
 * before the liquidation price.
 */
export function leverageFor(value: number, available: number, stopWidth: number): number {
  const needed = Math.ceil(value / Math.max(available * 0.45, 0.01));
  const safe = Math.floor(1 / (stopWidth + 0.01));
  return Math.max(1, Math.min(MAX_LEVERAGE, safe, Number.isFinite(needed) ? needed : MAX_LEVERAGE));
}

/** Fills in what the simple panel does not ask. `aim` is null when the person has put the target somewhere themselves. */
export function simplify(d: Draft, aim: number | null, market: number | null, money: Money): Draft {
  if (market === null || d.stop === "") return d;
  // Without a limit on the money, to see how large the position wants to be.
  const wish = planOf({ ...d, sizing: "risk", leverage: 1, targets: [] }, market, { balance: money.balance, available: "1000000000" });
  if (wish.entry === null || wish.risk === null || !(wish.value > 0)) return { ...d, sizing: "risk" };
  const width = Math.abs(wish.entry - Number(d.stop)) / wish.entry;
  const leverage = leverageFor(wish.value, Number(money.available), width);
  const targets = aim === null ? d.targets : [priceText(aimPrice(d.side, wish.entry, wish.entryFee / wish.value, wish.risk / wish.value, aim))];
  return { ...d, sizing: "risk", leverage, targets };
}

/** An amount in USDT as the share of the balance that a draft holds. */
export const riskShare = (usdt: number, balance: string) => plain(Number(((usdt / Number(balance)) * 100).toFixed(6)));

/** The most that pulling the size can put at risk, as a share of the balance. Typing allows more. */
const MOST_PULLED = 10;
/**
 * The amount after the size was pulled to `factor` times its width. Risk goes in steps people would choose themselves:
 * whole USDT, from 50 on in fives. `way` makes sure that a key press always changes something.
 */
export function resized(d: Draft, factor: number, balance: string, way: 1 | -1 | 0 = 0): string {
  const old = Number(d.amount);
  if (!(old > 0) || !(factor > 0)) return d.amount;
  const round = way > 0 ? Math.ceil : way < 0 ? Math.floor : Math.round;
  if (d.sizing !== "risk") return plain(Math.min(d.sizing === "percent" ? 100 : Infinity, Math.max(1, round(old * factor))));
  const money = Number(balance);
  // Two decimals first: 1.1 times 50 is a hair more than 55 to a computer.
  const wish = Number((((old * money) / 100) * factor).toFixed(2));
  const step = wish >= 50 ? 5 : 1;
  return riskShare(Math.min((money * MOST_PULLED) / 100, Math.max(1, round(wish / step) * step)), balance);
}

/** True when the price has moved so close to the stop, or past it, that the trade would end at once. */
export function stopTooClose(d: Draft, plan: Plan): boolean {
  if (d.stop === "" || plan.entry === null) return false;
  const away = ((plan.entry - Number(d.stop)) / plan.entry) * (d.side === "long" ? 1 : -1);
  return away < 0.0008;
}

/* ---------- A trade that runs ---------- */

const signOf = (t: PaperTrade) => (t.side === "long" ? 1 : -1);

/** Final result of the whole trade if the open part leaves at `price`, with the parts closed before and every fee. */
function resultAt(t: PaperTrade, price: number, fee: number, qty = Number(t.remaining)): number {
  const made = (price - Number(t.entry)) * signOf(t) * qty - price * qty * fee;
  const held = Number(t.remaining) > 0 ? (Number(t.margin) * qty) / Number(t.remaining) : 0;
  return Math.max(-held, made);
}

/** Final result if the stop is hit now. Null without a stop. */
export function ifStopped(t: PaperTrade, stop = t.stop): number | null {
  if (stop === null || t.entry === null || t.status !== "open") return null;
  return Number(t.realised) + resultAt(t, Number(slipped(stop, t.side === "short")), Number(TAKER_FEE));
}

/** Final result if every target that is left is hit. Null without targets. */
export function ifTargets(t: PaperTrade): number | null {
  const ahead = t.targets.filter((x) => x.hitAt === null);
  if (ahead.length === 0 || t.entry === null || t.status !== "open") return null;
  const total = ahead.reduce((sum, x) => sum + x.share, 0);
  return ahead.reduce((sum, x) => sum + resultAt(t, Number(x.price), Number(MAKER_FEE), (Number(t.remaining) * x.share) / total), Number(t.realised));
}

/**
 * What each target that is left brings, after fees, with its line at `prices`. The last one shows how the whole trade ends,
 * the same figure as `ifTargets`. One of several shows its own part.
 */
export function atTargets(t: PaperTrade, prices: readonly number[]): number[] {
  const ahead = t.targets.filter((x) => x.hitAt === null);
  if (ahead.length === 1) return [Number(t.realised) + resultAt(t, prices[0], Number(MAKER_FEE))];
  const entry = t.fills.find((f) => f.kind === "entry");
  const paid = entry ? Number(entry.fee) / Number(entry.qty) : 0;
  const total = ahead.reduce((sum, x) => sum + x.share, 0);
  return ahead.map((x, i) => {
    const qty = (Number(t.remaining) * x.share) / total;
    return resultAt(t, prices[i], Number(MAKER_FEE), qty) - paid * qty;
  });
}

/** A first stop or target for a trade that runs without one: 1% from the price now, or twice the way to the stop. */
export function exitFor(t: PaperTrade, kind: "stop" | "target", price: number): string {
  const as: Draft = { symbol: t.symbol, side: t.side, type: "market", price: "", sizing: "usdt", amount: t.margin, leverage: t.leverage, stop: t.stop ?? "", targets: [], trail: false, signalId: null, setup: null };
  return suggest(as, kind, price, price * 0.01);
}

/** What the first stop would have cost, for the sentence after closing. Null without a first stop. */
export function plannedLoss(t: PaperTrade): number | null {
  const entry = t.fills.find((f) => f.kind === "entry");
  if (!entry || t.firstStop === null) return null;
  const qty = Number(entry.qty);
  const out = Number(slipped(t.firstStop, t.side === "short"));
  return Math.max(0, -((out - Number(entry.price)) * signOf(t) * qty - out * qty * Number(TAKER_FEE) - Number(entry.fee)));
}

export type Verdict = "win" | "even" | "planned" | "more" | "wide" | "early" | "raised" | "less" | "noStop" | "wiped";

/** Which honest sentence fits a finished trade. It compares the result with what the person had decided at the start. */
export function verdictOf(t: PaperTrade): Verdict {
  const result = Number(t.realised);
  const last = t.fills.at(-1)?.kind;
  if (last === "liquidation") return "wiped";
  const plan = plannedLoss(t);
  if (Math.abs(result) < (plan ? plan * 0.03 : 0.5)) return "even";
  if (result > 0) return "win";
  if (plan === null) return "noStop";
  if (-result > plan * 1.1) {
    const further = t.stop === null || (Number(t.stop) - Number(t.firstStop)) * signOf(t) < 0;
    return further ? "wide" : "more";
  }
  if (-result > plan * 0.9) return "planned";
  if (last === "manual") return "early";
  return t.stop !== t.firstStop ? "raised" : "less";
}

/** What the whole trade ends with if it is closed right now, every fee and the worse market price counted. */
export const ifClosed = (t: PaperTrade, price: number): number | null => ifStopped(t, plain(price));

export interface Costs {
  fees: number;
  /** Market orders fill a little worse than the last price. This is what that came to. */
  gap: number;
  /** What the market itself did, before both. Fees and gap taken off give the result. */
  move: number;
}
/** Where a result came from, so a small loss after half a minute can be understood. */
export function costsOf(t: PaperTrade): Costs {
  const [slip, between] = [Number(SLIPPAGE), (Number(MAKER_FEE) + Number(TAKER_FEE)) / 2];
  let [fees, gap] = [0, 0];
  for (const f of t.fills) {
    const [price, qty, fee] = [Number(f.price), Number(f.qty), Number(f.fee)];
    fees += fee;
    // Only fills at the market pay the higher fee, and only those are worse than the last price.
    if (!(price * qty > 0) || fee / (price * qty) < between) continue;
    const buying = (f.kind === "entry") === (t.side === "long");
    gap += Math.abs(price - price / (buying ? 1 + slip : 1 - slip)) * qty;
  }
  return { fees, gap, move: Number(t.realised) + fees + gap };
}

/** What ended a trade, for one everyday sentence. "flat": closed by hand before the market had moved more than the costs. */
export type Why = "target" | "stop" | "with" | "against" | "flat" | "day";
export function whyOf(t: PaperTrade): { why: Why; rose: boolean } | null {
  const last = t.fills.at(-1);
  if (!last || last.kind === "entry" || last.kind === "liquidation") return null;
  const long = t.side === "long";
  if (last.kind === "target") return { why: "target", rose: long };
  if (last.kind === "stop") return { why: "stop", rose: !long };
  if (last.actionId === "day-over") return { why: "day", rose: long };
  const { fees, gap, move } = costsOf(t);
  if (Math.abs(move) <= fees + gap) return { why: "flat", rose: long };
  return move > 0 ? { why: "with", rose: long } : { why: "against", rose: !long };
}

/** What "less" and "more" risk step through, in percent of the balance. Typing allows anything between. */
const RISK_STEPS = [0.25, 0.5, 1, 1.5, 2, 3, 5, 10] as const;
/** The next step from here. The same amount at the end of the steps. */
export function nextRisk(amount: string, way: 1 | -1): string {
  const now = Number(amount) || 0;
  const next = way > 0 ? RISK_STEPS.find((n) => n > now + 1e-6) : RISK_STEPS.findLast((n) => n < now - 1e-6);
  return next === undefined ? amount : String(next);
}
