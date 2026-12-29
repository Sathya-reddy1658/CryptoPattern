import type { FullSignal, Signal, SignalEvent, SignalsQuery } from "@/lib/contracts";
import { fill } from "./fill";
import type { SceneWords } from "./scene-words";
import { priceText, tabOf, targetsHit } from "./signals";

/*
 * What a signal says, in plain words. The homepage, the board and the signal page all use these sentences, so people
 * learn one way to read a trade.
 */

export type Ending = "tp3" | "stopped" | "breakeven" | "trailing" | "early" | "never" | "running" | "waiting";
export function endingOf(s: FullSignal): Ending {
  if (s.status === "waiting" || s.status === "tp3" || s.status === "stopped" || s.status === "breakeven") return s.status;
  if (s.status === "cancelled") return "never";
  if (s.status === "closed") return s.events.some((e) => e.kind === "trailing_stop") ? "trailing" : "early";
  return "running";
}

/** Where the stop is after these events: at the first stop, then at the entry, then at target 1. */
export function stopAfter(s: Pick<FullSignal, "stop" | "entry" | "targets">, events: Pick<SignalEvent, "kind">[]): string {
  if (events.some((e) => e.kind === "tp2")) return s.targets[0];
  return events.some((e) => e.kind === "tp1") ? s.entry : s.stop;
}

const share = (price: number, level: string) => Math.abs(Number(level) / price - 1);
export const awayFrom = (price: number, level: string) => `${(share(price, level) * 100).toFixed(1)}%`;

/** True when the price is on the losing side of the entry. */
export const isBehind = (s: Pick<FullSignal, "direction" | "entry">, price: number) => (s.direction === "long" ? price < Number(s.entry) : price > Number(s.entry));

/** Between the stop and the next target: 0 is at the stop, 1 at the target. */
export function between(s: FullSignal, price: number): number {
  const next = Number(s.targets[Math.min(targetsHit(s), 2)]);
  const stop = Number(s.currentStop ?? s.stop);
  return Math.min(1, Math.max(0, (price - stop) / (next - stop)));
}

/** "falls another 1.5%": which way the price has to go to a level, and how far. */
const toLevel = (text: string, price: number, level: string, w: SceneWords) => fill(text, { move: Number(level) > price ? w.where.rises : w.where.falls, gap: awayFrom(price, level) });

/** Where this signal stands now, and what would happen next. It names whichever is nearer, the stop or the next target. */
export function whereNow(s: Signal, price: number | null, w: SceneWords): string {
  const tab = tabOf(s.status);
  if (s.locked) return `${tab === "waiting" ? w.where.waiting : w.where.running} ${w.where.locked}`;
  if (tab === "closed") return w.ended[endingOf(s)];
  if (tab === "waiting") return `${w.where.waiting} ${price === null ? w.where.noPrice : toLevel(w.where.start, price, s.entry, w)}`;
  const hit = targetsHit(s);
  const start = [w.where.running, w.where.hit1, w.where.hit2][Math.min(hit, 2)];
  if (price === null) return `${start} ${w.where.noPrice}`;
  const stop = s.currentStop ?? s.stop;
  const target = s.targets[Math.min(hit, 2)];
  // Between two checks of the market the price can already be past a level. "Another 0.3%" would be wrong then.
  const sign = s.direction === "long" ? 1 : -1;
  if ((price - Number(stop)) * sign <= 0) return `${start} ${w.where.atStop}`;
  if ((price - Number(target)) * sign >= 0) return `${start} ${w.where.atTarget}`;
  return `${start} ${share(price, stop) < share(price, target) ? toLevel(hit ? w.where.out : w.where.loss, price, stop, w) : toLevel(w.where.profits[Math.min(hit, 2)], price, target, w)}`;
}

export interface WhatIf {
  side: "out" | "up" | "calm";
  text: string;
  /** False before the entry: then a price move means nothing for the trade. */
  on: boolean;
  /** The price the trade has here. Past the stop or the last target it is already closed, so the number stays there. */
  price: number;
}
/** What the plan does if the price goes to `at`. `now` tells from which side a waiting signal would be entered. */
export function whatIf(s: FullSignal, at: number, now: number | null, w: SceneWords): WhatIf {
  const sign = s.direction === "long" ? 1 : -1;
  const past = (level: string) => (at - Number(level)) * sign >= 0;
  if (s.status === "waiting") {
    const from = Math.sign((now ?? Number(s.marketPriceAtPost ?? s.targets[0])) - Number(s.entry));
    if (from !== 0 && Math.sign(at - Number(s.entry)) === from) return { side: "calm", text: w.if.notIn, on: false, price: at };
    if (!past(s.stop) || at === Number(s.stop)) return { side: "out", text: w.if.inAndOut, on: true, price: Number(s.stop) };
    return { side: "calm", text: w.if.in, on: true, price: at };
  }
  const hit = targetsHit(s);
  const stop = s.currentStop ?? s.stop;
  if (at === Number(stop) || !past(stop)) return { side: "out", text: hit ? w.if.outLater : w.if.out, on: true, price: Number(stop) };
  const reached = s.targets.filter(past).length;
  return reached > hit ? { side: "up", text: w.if.targets[reached - 1], on: true, price: reached === 3 ? Number(s.targets[2]) : at } : { side: "calm", text: w.if.calm, on: true, price: at };
}

/** How far a price is from the entry, seen from the trade: plus is good for it, long or short. */
export const moveFrom = (s: Pick<FullSignal, "direction" | "entry">, at: number) => (at / Number(s.entry) - 1) * (s.direction === "long" ? 1 : -1);

/** The last price the record proves. */
export const lastPriced = (s: FullSignal) => [...s.events].reverse().find((e) => e.price !== null)?.price ?? null;

const RANK: Record<string, number> = { active: 0, waiting: 1, closed: 2 };
/** Running first, then waiting, then finished. Inside each, open before locked and newest first. */
export function inOrder(signals: Signal[]): Signal[] {
  return [...signals].sort((a, b) => RANK[tabOf(a.status)] - RANK[tabOf(b.status)] || Number(tabOf(a.status) !== "closed" && a.locked) - Number(tabOf(b.status) !== "closed" && b.locked) || b.createdAt.localeCompare(a.createdAt));
}

export const matches = (s: Signal, f: SignalsQuery) => (!f.status || tabOf(s.status) === f.status) && (!f.symbol || s.symbol === f.symbol) && (!f.direction || s.direction === f.direction);

/** The five levels: what the plan does there in everyday words, then the trading word. `step` is the order they are explained in. */
export function levelsOf(s: Pick<FullSignal, "stop" | "entry" | "targets" | "direction">, w: SceneWords) {
  return [
    { key: "stop", say: w.givesUp, term: w.stop, value: s.stop, tone: "down", step: 2 },
    { key: "entry", say: s.direction === "long" ? w.buys : w.sells, term: w.entry, value: s.entry, tone: "gold", step: 1 },
    ...s.targets.map((value, i) => ({ key: `tp${i + 1}`, say: w.profits[i], term: `TP${i + 1}`, value, tone: "up", step: 3 })),
  ];
}
export const levelsText = (s: FullSignal, w: SceneWords) => levelsOf(s, w).map((l) => `${l.say}: ${priceText(l.value)} (${l.term})`).join(". ");
