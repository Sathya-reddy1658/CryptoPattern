import type { Candle, FullSignal, SignalEventKind } from "@/lib/contracts";
import type { Bar } from "@/lib/ui/trade";

/** Something that happened to the trade. `head` is where: 3.5 is halfway through the fourth candle. */
export interface Moment {
  head: number;
  kind: SignalEventKind;
  at: string;
  price: number | null;
  share: number;
}
export interface Run {
  bars: Bar[];
  /** Where the signal was posted. */
  start: number;
  moments: Moment[];
  /** The price along the way: open and close of every candle, and the exact price of every event. */
  knots: [head: number, price: number][];
}
export interface Now {
  price: number;
  /** After fees. Null while nothing has been bought or sold yet. */
  result: number | null;
  /** Each part that was closed so far, with what it made before fees. */
  closed: { share: number; move: number; kind: SignalEventKind }[];
  /** How much of the trade is still running, 0 to 1. */
  open: number;
  stop: number;
  last: Moment | null;
  done: boolean;
}

/** What each part of the trade made before fees, once it is over. Needs no candles. */
export const partsOf = (signal: FullSignal): Now["closed"] => {
  const entry = Number(signal.fillPrice ?? signal.entry);
  return signal.events.filter((e) => e.closedShare > 0 && e.price !== null).map((e) => ({ share: e.closedShare, move: (Number(e.price) / entry - 1) * (signal.direction === "long" ? 1 : -1), kind: e.kind }));
};

/** Lines up the candles with what happened to the signal. */
export function makeRun(signal: FullSignal, candles: Candle[], step: number): Run {
  const spot = (iso: string) => {
    const t = Date.parse(iso);
    const i = candles.findIndex((c) => c.openTime + step > t);
    return i === -1 ? candles.length : i + Math.min(1, Math.max(0, (t - candles[i].openTime) / step));
  };
  const moments = signal.events
    .filter((e) => e.kind !== "note")
    .map((e) => ({ head: spot(e.at), kind: e.kind, at: e.at, price: e.price === null ? null : Number(e.price), share: e.closedShare }));
  const knots: Run["knots"] = candles.flatMap((c, i): Run["knots"] => [
    [i, c.open],
    [i + 1, c.close],
  ]);
  for (const m of moments) if (m.price !== null) knots.push([m.head, m.price]);
  return { bars: candles.map(({ open, high, low, close }) => ({ open, high, low, close })), start: spot(signal.createdAt), moments, knots: knots.sort((a, b) => a[0] - b[0]) };
}

function priceOn(knots: Run["knots"], head: number) {
  let i = knots.findIndex((k) => k[0] >= head);
  if (i === -1) i = knots.length - 1;
  const [b, a] = [knots[i], knots[Math.max(0, i - 1)]];
  return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * Math.min(1, (head - a[0]) / (b[0] - a[0]));
}

/** The trade as it stood at `head`. At the end it is the official result, never our own sum. */
export function stateAt(signal: FullSignal, run: Run, head: number): Now {
  const past = run.moments.filter((m) => m.head <= head + 1e-6);
  const price = priceOn(run.knots, head);
  const entered = past.some((m) => m.kind === "entry");
  const last = past.at(-1) ?? null;
  const done = past.length === run.moments.length && signal.closedAt !== null;
  const entry = Number(signal.fillPrice ?? signal.entry);
  const move = (p: number) => (p / entry - 1) * (signal.direction === "long" ? 1 : -1);
  const closed = past.filter((m) => m.share > 0 && m.price !== null).map((m) => ({ share: m.share, move: move(m.price!), kind: m.kind }));
  const open = entered && !done ? Math.max(0, 1 - closed.reduce((a, c) => a + c.share, 0)) : 0;
  const has = (kind: SignalEventKind) => past.some((m) => m.kind === kind);
  const stop = has("tp2") ? Number(signal.targets[0]) : has("tp1") ? entry : Number(signal.stop);
  const running = closed.reduce((a, c) => a + c.share * c.move, 0) + open * move(price) - signal.feesRate;
  return { price, result: done ? signal.resultAfterFees : entered ? running : null, closed, open, stop, last, done };
}
