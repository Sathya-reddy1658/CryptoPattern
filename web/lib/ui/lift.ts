import type { FullSignal, Signal, SignalEvent, SignalsQuery } from "@/lib/contracts";
import { tabOf } from "./signals";

/*
 * Every signal is a lift in the same building: basement = stop (-1), ground floor = entry (0), floors 1 to 3 = targets.
 * Up is always good for the trade, long or short, so all signals can stand on the same floors.
 */

export type LiftKind = "waiting" | "running" | "top" | "stopped" | "ground" | "parked" | "cancelled" | "locked";

export function liftKind(s: Signal): LiftKind {
  if (s.locked) return "locked";
  if (s.status === "waiting") return "waiting";
  if (s.status === "tp3") return "top";
  if (s.status === "stopped") return "stopped";
  if (s.status === "breakeven") return "ground";
  if (s.status === "closed") return "parked";
  if (s.status === "cancelled") return "cancelled";
  return "running";
}

/** The floor a price is on. Between two floors it is the share of the way, so 0.5 is halfway to TP1. */
export function floorOf(s: Pick<FullSignal, "direction" | "entry" | "stop" | "targets">, price: number): number {
  const sign = s.direction === "long" ? 1 : -1;
  const rungs = [s.stop, s.entry, ...s.targets].map((v) => Number(v) * sign);
  const p = price * sign;
  for (let i = 1; i < rungs.length; i++) if (p < rungs[i]) return i - 2 + (p - rungs[i - 1]) / (rungs[i] - rungs[i - 1]);
  return 3 + (p - rungs[4]) / (rungs[4] - rungs[3]);
}

/** A lift never leaves its shaft, however far the price runs. */
export const inShaft = (floor: number) => Math.min(3.25, Math.max(-1.15, floor));

/** Heights in the shaft, in percent from the top. */
const TOP = 17;
const STEP = 18.5;
export const heightOf = (floor: number) => TOP + (3 - floor) * STEP;

const pricedEvents = (s: FullSignal) => s.events.filter((e): e is SignalEvent & { price: string } => e.price !== null);

/** The last floor the record proves. Used for finished lifts, and when no price arrives. */
export function lastFloor(s: FullSignal): number {
  const last = pricedEvents(s).at(-1);
  return last ? floorOf(s, Number(last.price)) : 0;
}

/** The floors a lift stopped at, in order. */
export const routeOf = (s: FullSignal): number[] => pricedEvents(s).map((e) => inShaft(floorOf(s, Number(e.price))));

/** Where the stop is after an event: it moves up as targets are reached. */
export function stopFloor(events: Pick<SignalEvent, "kind">[]): -1 | 0 | 1 {
  if (events.some((e) => e.kind === "tp2")) return 1;
  return events.some((e) => e.kind === "tp1") ? 0 : -1;
}

/** Between the stop and the next target: 0 is at the stop, 1 at the target. */
export function between(s: FullSignal, price: number): number {
  const next = Number(s.targets[Math.min(stopFloor(s.events) + 1, 2)]);
  const stop = Number(s.currentStop ?? s.stop);
  return Math.min(1, Math.max(0, (price - stop) / (next - stop)));
}

export const awayFrom = (price: number, level: string) => `${(Math.abs(Number(level) / price - 1) * 100).toFixed(1)}%`;

const RANK: Record<string, number> = { active: 0, waiting: 1, closed: 2 };
/** Running first, then waiting, then finished. Inside each, open before locked and newest first. */
export function inOrder(signals: Signal[]): Signal[] {
  return [...signals].sort((a, b) => RANK[tabOf(a.status)] - RANK[tabOf(b.status)] || Number(tabOf(a.status) !== "closed" && a.locked) - Number(tabOf(b.status) !== "closed" && b.locked) || b.createdAt.localeCompare(a.createdAt));
}

export const matches = (s: Signal, f: SignalsQuery) => (!f.status || tabOf(s.status) === f.status) && (!f.symbol || s.symbol === f.symbol) && (!f.direction || s.direction === f.direction);

export interface News {
  signal: FullSignal;
  event: SignalEvent;
}
/** What happened last, straight from the record. Locked signals send no events, so none can appear here. */
export function newsOf(signals: Signal[], count: number): News[] {
  return signals
    .filter((s): s is FullSignal => !s.locked)
    .flatMap((signal) => signal.events.filter((e) => e.kind !== "note").map((event) => ({ signal, event })))
    .sort((a, b) => b.event.at.localeCompare(a.event.at) || b.event.sequence - a.event.sequence)
    .slice(0, count);
}

export type Ending = "tp3" | "stopped" | "breakeven" | "trailing" | "early" | "never" | "running" | "waiting";
export function endingOf(s: FullSignal): Ending {
  const kind = liftKind(s);
  if (kind === "waiting" || kind === "running" || kind === "stopped") return kind;
  if (kind === "top") return "tp3";
  if (kind === "ground") return "breakeven";
  if (kind === "cancelled") return "never";
  return s.events.some((e) => e.kind === "trailing_stop") ? "trailing" : "early";
}
