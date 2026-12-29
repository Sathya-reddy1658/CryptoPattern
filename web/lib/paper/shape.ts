import type { Candle, PaperTrade } from "@/lib/contracts";
import { SHARES, type Draft, type Plan } from "./plan";

/*
 * A trade as a shape on the chart. Its height is how far the price may go, its width is how many coins are held.
 * Height times width is money, so the red area IS what can be lost and the green area IS what can be made, before fees.
 * A closer stop with the same risk makes the red block wider, never larger.
 */
export interface Shape {
  entry: number;
  /** Where the loss ends: the stop, or without one the liquidation price. Null when there is neither. */
  floor: number | null;
  /** There is no stop, so the floor is not something the person decided. */
  bare: boolean;
  /** Coins held now. */
  qty: number;
  /** The way to each target, nearest first, with the coins still held on that part of the way. */
  steps: { to: number; qty: number }[];
}

/** Every target takes its share off, so the green block becomes narrower like stairs. */
function stairs(qty: number, targets: { price: number; share: number }[]) {
  const total = targets.reduce((sum, t) => sum + t.share, 0);
  let left = qty;
  return targets.map((t) => {
    const step = { to: t.price, qty: left };
    left -= (qty * t.share) / total;
    return step;
  });
}

export function shapeOfPlan(d: Draft, plan: Plan): Shape | null {
  if (plan.entry === null || !(plan.qty > 0)) return null;
  const stop = Number(d.stop);
  const targets = d.targets.map(Number).filter((t) => t > 0);
  const sign = d.side === "long" ? 1 : -1;
  const right = targets.filter((t) => (t - plan.entry!) * sign > 0);
  const bare = !(stop > 0);
  const floor = bare ? plan.liquidation : (plan.entry - stop) * sign > 0 ? stop : null;
  return { entry: plan.entry, floor, bare, qty: plan.qty, steps: stairs(plan.qty, right.map((price, i) => ({ price, share: SHARES[d.targets.length][i] }))) };
}

/** `at` gives the price of a line that is being dragged. */
export function shapeOfTrade(t: PaperTrade, at: (key: string, price: string) => number = (_, price) => Number(price)): Shape | null {
  const entry = t.entry ? Number(t.entry) : t.price ? at("price", t.price) : 0;
  // An order that waits has no coins yet: the size it asked for, at its own price.
  const qty = t.status === "open" ? Number(t.remaining) : (Number(t.margin) * t.leverage) / entry;
  if (!(entry > 0) || !(qty > 0)) return null;
  const sign = t.side === "long" ? 1 : -1;
  const stop = t.stop ? at("stop", t.stop) : null;
  const ahead = t.targets.filter((x) => x.hitAt === null).map((x, i) => ({ price: at(`t${i}`, x.price), share: x.share }));
  return {
    entry,
    // A stop moved past the entry no longer marks a loss.
    floor: stop === null ? (t.liquidation ? Number(t.liquidation) : null) : (entry - stop) * sign > 0 ? stop : null,
    bare: stop === null,
    qty,
    steps: stairs(qty, ahead.filter((x) => (x.price - entry) * sign > 0)),
  };
}

/**
 * What a finished trade really made or lost, as a shape. Every part that closed with a gain is one stair, so the green
 * area less the red one is the result before fees. Parts that closed with a loss at different prices share their average.
 */
export function shapeOfResult(t: PaperTrade): Shape | null {
  const entry = Number(t.entry);
  const qty = Number(t.qty);
  if (!(entry > 0) || !(qty > 0)) return null;
  const sign = t.side === "long" ? 1 : -1;
  const exits = t.fills.filter((f) => f.kind !== "entry").map((f) => ({ price: Number(f.price), qty: Number(f.qty), won: (Number(f.price) - entry) * sign }));
  const won = exits.filter((x) => x.won > 0).sort((a, b) => a.won - b.won);
  const lost = exits.reduce((sum, x) => sum + Math.max(0, -x.won) * x.qty, 0);
  return {
    entry,
    floor: lost > 0 ? entry - (sign * lost) / qty : null,
    bare: false,
    qty,
    steps: won.map((x, i) => ({ to: x.price, qty: won.slice(i).reduce((sum, y) => sum + y.qty, 0) })),
  };
}

/** Money in the red area, before fees. */
export const lossArea = (s: Shape) => (s.floor === null ? 0 : Math.abs(s.entry - s.floor) * s.qty);
/** Money in the green area, before fees. */
export const gainArea = (s: Shape) => s.steps.reduce((sum, step, i) => sum + Math.abs(step.to - (i ? s.steps[i - 1].to : s.entry)) * step.qty, 0);

/** The width in pixels that makes `area` square pixels stand for each unit of money, at this scale of the chart. */
export const widthOf = (qty: number, pricePerPixel: number, area: number) => qty * pricePerPixel * area;

/* ---------- A finished trade, played again ---------- */

export const FILM_STEPS = { "1s": 1_000, "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000 } as const;
export type FilmStep = keyof typeof FILM_STEPS;
const MOST = 120;
const BEFORE = 30;

/** The smallest candles with which the whole trade still fits on one screen, and the time they have to cover. `least` is the smallest there is. */
export function filmOf(t: PaperTrade, least: FilmStep = "1s"): { step: FilmStep; from: number; to: number } | null {
  const [first, last] = [t.fills[0], t.fills.at(-1)];
  if (t.status !== "closed" || !first || !last) return null;
  const [start, end] = [Date.parse(first.at), Date.parse(last.at)];
  const names = Object.keys(FILM_STEPS) as FilmStep[];
  const step = names.slice(names.indexOf(least)).find((n) => (end - start) / FILM_STEPS[n] <= MOST) ?? "1d";
  const size = FILM_STEPS[step];
  return { step, from: Math.floor(start / size) * size - BEFORE * size, to: end };
}

/** The trade as it stood after its first `count` fills. */
export function tradeAfter(t: PaperTrade, count: number): PaperTrade {
  const fills = t.fills.slice(0, count);
  const gone = fills.reduce((sum, f) => (f.kind === "entry" ? sum : sum + Number(f.qty)), 0);
  const hit = new Set(fills.map((f) => f.target));
  const open = count > 0 && count < t.fills.length;
  return {
    ...t,
    fills,
    status: open ? "open" : t.status,
    stop: t.firstStop,
    remaining: open ? String(Math.max(0, Number(t.qty) - gone)) : "0",
    targets: t.targets.map((x, i) => ({ ...x, hitAt: hit.has(i + 1) ? (x.hitAt ?? t.closedAt) : null })),
  };
}

/** A scale that holds all candles and the levels of the trade, so nothing jumps while it plays. */
export function filmRange(candles: Candle[], levels: number[]): [number, number] {
  let low = Math.min(...candles.map((c) => c.low), levels[0]);
  let high = Math.max(...candles.map((c) => c.high), levels[0]);
  const tall = Math.max(high - low, levels[0] * 0.0005);
  for (const l of levels) {
    // A level far away would make the candles flat.
    if (l < low && high - l < tall * 4) low = l;
    if (l > high && l - low < tall * 4) high = l;
  }
  const pad = Math.max((high - low) * 0.14, levels[0] * 0.0002);
  return [low - pad, high + pad];
}
