import type { Candle } from "@/lib/contracts";
import type { ExchangeInterval } from "../market/exchange";
import { plain, tradeResult } from "./decimal";
import { applyEvent, isFinished, SPLIT, type NewEvent, type SignalState } from "./state";

/*
 * Follows one signal through market candles. It only calculates: reading prices and saving events happen elsewhere.
 *
 * It scans one-hour candles. When a candle touches a price that matters, it opens the one-minute candles inside,
 * then the one-second candles, so events are found in their true order. The answer depends only on past
 * candles, never on when or how often the tracker runs.
 */
export interface CandleSource {
  /** Every finished candle that opens in [from, to), oldest first. */
  range(interval: ExchangeInterval, from: number, to: number): Promise<Candle[]>;
  /** The first candle that opens at or after `from`, or null if there is none yet. */
  next(interval: ExchangeInterval, from: number): Promise<Candle | null>;
}

const LEVELS = [
  { interval: "1h", step: 3_600_000 },
  { interval: "1m", step: 60_000 },
  { interval: "1s", step: 1_000 },
] as const;
const FINEST = LEVELS.length - 1;

/** Which way the market must move to reach the entry. */
const mustFall = (state: SignalState, reference: number) => reference >= Number(state.plan.entry);

/** +1 for a long, -1 for a short: multiplying by it lets one rule serve both. */
const signOf = (state: SignalState) => (state.plan.direction === "long" ? 1 : -1);

/** The candle's worst and best price for this signal. */
const worst = (c: Candle, sign: number) => (sign > 0 ? c.low : c.high);
const best = (c: Candle, sign: number) => (sign > 0 ? c.high : c.low);

const entryTouched = (state: SignalState, c: Candle, reference: number) =>
  mustFall(state, reference) ? c.low <= Number(state.plan.entry) : c.high >= Number(state.plan.entry);

const stopTouched = (state: SignalState, c: Candle) => {
  const sign = signOf(state);
  return worst(c, sign) * sign <= Number(state.currentStop) * sign;
};

const targetTouched = (state: SignalState, c: Candle) => {
  const sign = signOf(state);
  return best(c, sign) * sign >= Number(state.plan.targets[state.nextTarget]) * sign;
};

const matters = (state: SignalState, c: Candle, reference: number) =>
  state.status === "waiting" ? entryTouched(state, c, reference) : stopTouched(state, c) || targetTouched(state, c);

/** The worse of a planned price and the candle's first price: after a jump, nobody gets the planned price. */
function worseOf(planned: string, open: number, sign: number): string {
  return open * sign < Number(planned) * sign ? plain(open) : planned;
}

/** Reads the events out of one candle that cannot be split any further. */
export function eventsInCandle(state: SignalState, c: Candle, reference: number, seenOn: NewEvent["seenOn"]): NewEvent[] {
  const events: NewEvent[] = [];
  const at = new Date(c.openTime).toISOString();
  const sign = signOf(state);
  const add = (event: Pick<NewEvent, "kind" | "price" | "closedPercent"> & { unclear?: boolean }) => {
    const full = { at, resultAfterFees: null, text: null, seenOn, unclear: false, ...event } as NewEvent;
    if (full.kind === "tp3" || full.kind === "stopped" || full.kind === "breakeven" || full.kind === "trailing_stop")
      full.resultAfterFees = tradeResult(
        state.plan.direction,
        state.fillPrice!,
        [...state.fills, { percent: full.closedPercent, price: full.price! }],
        state.plan.feesRate,
      );
    events.push(full);
    state = applyEvent(state, full.kind, full);
  };
  const stopOut = (price: string, unclear: boolean) =>
    add({ kind: STOP_KIND[state.nextTarget], price, closedPercent: state.remaining, unclear });

  if (state.status === "waiting") {
    if (!entryTouched(state, c, reference)) return [];
    // A limit order (buy lower, sell higher) fills at its price. A breakout order can only fill at that price or worse.
    const isLimit = mustFall(state, reference) === sign > 0;
    const entry = state.plan.entry;
    const jumped = !isLimit && c.open * sign > Number(entry) * sign;
    add({ kind: "entry", price: jumped ? plain(c.open) : entry, closedPercent: 0 });
    // For a limit order the stop lies beyond the entry, so reaching it proves both. Otherwise the order is unclear.
    // A target in this same candle may have come before the entry, so it is not counted here.
    if (stopTouched(state, c)) stopOut(isLimit ? worseOf(state.plan.stop, c.open, sign) : state.plan.stop, !isLimit);
    return events;
  }

  if (stopTouched(state, c)) {
    const openedBeyond = c.open * sign <= Number(state.currentStop) * sign;
    stopOut(worseOf(state.currentStop!, c.open, sign), !openedBeyond && targetTouched(state, c));
    return events;
  }
  while (!isFinished(state) && targetTouched(state, c)) {
    const i = state.nextTarget;
    add({ kind: (["tp1", "tp2", "tp3"] as const)[i], price: state.plan.targets[i], closedPercent: SPLIT[i] });
  }
  // The moved stop counts from the next candle, unless this one already ended beyond it.
  if (events.length > 0 && !isFinished(state) && c.close * sign <= Number(state.currentStop) * sign)
    stopOut(state.currentStop!, false);
  return events;
}

/** What it is called when the stop is hit, by number of targets reached before. */
const STOP_KIND = ["stopped", "breakeven", "trailing_stop"] as const;

export interface Advance {
  state: SignalState;
  events: NewEvent[];
  /** Everything before this moment has been checked. The next run starts here. */
  checkedUntil: number;
  /** Price that decided the direction to the entry. */
  reference: number | null;
}

/** Follows a signal from `from` to `to`, both on whole seconds. Stops early where the exchange has no data yet. */
export async function advance(
  start: SignalState,
  startReference: number | null,
  from: number,
  to: number,
  source: CandleSource,
): Promise<Advance> {
  let state = start;
  let reference = startReference;
  const events: NewEvent[] = [];
  const take = (found: NewEvent[]) => {
    for (const event of found) state = applyEvent(state, event.kind, event);
    events.push(...found);
  };

  async function read(list: Candle[], level: number) {
    for (const c of list) {
      if (isFinished(state)) return;
      if (!matters(state, c, reference!)) continue;
      if (level < FINEST) {
        const finer = LEVELS[level + 1];
        const inside = await source.range(finer.interval, c.openTime, c.openTime + LEVELS[level].step);
        // Use the smaller candles only if they show the whole move. If some are missing, judge the larger one.
        const complete =
          inside.length > 0 &&
          Math.max(...inside.map((i) => i.high)) >= c.high &&
          Math.min(...inside.map((i) => i.low)) <= c.low;
        if (complete) {
          await read(inside, level + 1);
          continue;
        }
      }
      take(eventsInCandle(state, c, reference!, LEVELS[level].interval));
    }
  }

  /** Returns how far it got. */
  async function walk(a: number, b: number, level: number): Promise<number> {
    if (a >= b) return b;
    const { interval, step } = LEVELS[level];
    const first = Math.ceil(a / step) * step;
    const last = Math.floor(b / step) * step;
    if (level < FINEST && first >= last) return walk(a, b, level + 1);
    if (level < FINEST) {
      const reached = await walk(a, first, level + 1);
      if (reached < first || isFinished(state)) return reached;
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
    if (covered < last || isFinished(state)) return covered;
    return level < FINEST ? walk(last, b, level + 1) : last;
  }

  if (reference === null) {
    const first = await source.next("1s", from);
    if (!first || first.openTime >= to) return { state, events, checkedUntil: from, reference };
    reference = first.open;
  }

  let checkedUntil = from;
  if (state.status === "waiting") {
    const expiresAt = Date.parse(state.plan.expiresAt);
    const deadline = Math.min(to, expiresAt);
    if (from < deadline) checkedUntil = await walk(from, deadline, 0);
    if (state.status === "waiting" && checkedUntil >= expiresAt)
      take([{ kind: "expired", at: state.plan.expiresAt, price: null, closedPercent: 0, ...NO_TRADE }]);
    // Stop here if it is over, still waiting, or the candles ran out before the deadline.
    if (isFinished(state) || state.status === "waiting" || checkedUntil < deadline)
      return { state, events, checkedUntil, reference };
  }
  checkedUntil = await walk(checkedUntil, to, 0);
  return { state, events, checkedUntil, reference };
}

const NO_TRADE = { resultAfterFees: null, text: null, seenOn: "1m", unclear: false } as const;
