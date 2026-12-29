import type { FullSignal, Signal, SignalEvent, SignalEventKind, SignalsQuery, SignalsResponse, SignalStatus, SignalTab } from "@/lib/contracts";
import { LEVELS, priceOf } from "../trade";

/** Made-up signals in the backend's shape. Every one has `example: true`, so the cards say "Example". */

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 28, 4, 30) + minutes * 60_000).toISOString();

const event = (kind: SignalEventKind, minutes: number, price: string | null, closedShare = 0): SignalEvent => ({
  kind,
  at: at(minutes),
  recordedAt: at(minutes),
  price,
  closedShare,
  text: null,
  unclear: false,
  sequence: 0,
  previousHash: null,
  hash: "example",
});

type Draft = Pick<FullSignal, "coin" | "direction" | "timeframe" | "pattern" | "status" | "entry" | "stop" | "targets" | "reason" | "currentStop" | "resultAfterFees" | "events">;
const full = (d: Draft): FullSignal => ({
  id: `example-${d.coin.toLowerCase()}`,
  example: true,
  symbol: `${d.coin}USDT`,
  createdAt: at(0),
  locked: false,
  expiresAt: at(2880),
  marketPriceAtPost: null,
  filledAt: d.status === "waiting" ? null : at(60),
  fillPrice: d.status === "waiting" ? null : d.entry,
  closedAt: tabOf(d.status) === "closed" ? at(1500) : null,
  feesRate: 0.002,
  ...d,
});

export function tabOf(status: SignalStatus): SignalTab {
  if (status === "waiting") return "waiting";
  return status === "active" || status === "tp1" || status === "tp2" ? "active" : "closed";
}

const story = (level: keyof typeof LEVELS) => String(Math.round(priceOf(LEVELS[level])));
/** Half closed at TP1, a quarter at TP2, a quarter at TP3, after 0.2% fees. */
const storyResult = (priceOf(LEVELS.tp1) * 0.5 + priceOf(LEVELS.tp2) * 0.25 + priceOf(LEVELS.tp3) * 0.25) / priceOf(LEVELS.entry) - 1 - 0.002;

const examples: Signal[] = [
  // The trade from the scroll story. Its card lands here.
  full({
    coin: "BTC",
    direction: "long",
    timeframe: "4h",
    pattern: "bull-flag",
    status: "tp3",
    entry: story("entry"),
    stop: story("stop"),
    targets: [story("tp1"), story("tp2"), story("tp3")],
    reason: "Sharp rise, then a tidy pullback. Entry sits above the flag, stop below it.",
    currentStop: null,
    resultAfterFees: storyResult,
    events: [event("created", 0, null), event("entry", 60, story("entry")), event("tp1", 400, story("tp1"), 0.5), event("tp2", 800, story("tp2"), 0.25), event("tp3", 1500, story("tp3"), 0.25)],
  }),
  full({
    coin: "ETH",
    direction: "short",
    timeframe: "4h",
    pattern: "head-and-shoulders",
    status: "tp1",
    entry: "1620",
    stop: "1668",
    targets: ["1572", "1524", "1476"],
    reason: "Three peaks with the middle one highest, and price closed under the neckline.",
    currentStop: "1620",
    resultAfterFees: null,
    events: [event("created", 0, null), event("entry", 60, "1620"), event("tp1", 500, "1572", 0.5)],
  }),
  full({
    coin: "XRP",
    direction: "long",
    timeframe: "1h",
    pattern: "ascending-triangle",
    status: "stopped",
    entry: "0.7820",
    stop: "0.7590",
    targets: ["0.8050", "0.8280", "0.8510"],
    reason: "Rising lows under a flat top. The breakout did not hold.",
    currentStop: null,
    resultAfterFees: 0.759 / 0.782 - 1 - 0.002,
    events: [event("created", 0, null), event("entry", 60, "0.7820"), event("stopped", 300, "0.7590", 1)],
  }),
  full({
    coin: "SOL",
    direction: "long",
    timeframe: "1d",
    pattern: "double-bottom",
    status: "waiting",
    entry: "64.20",
    stop: "60.10",
    targets: ["68.30", "72.40", "76.50"],
    reason: "Two lows at the same price. Waiting for a close above the middle peak.",
    currentStop: "60.10",
    resultAfterFees: null,
    events: [event("created", 0, null)],
  }),
  { id: "example-pro", example: true, symbol: "ADAUSDT", coin: "ADA", direction: "short", timeframe: "4h", pattern: null, status: "active", createdAt: at(0), locked: true },
];

export function sampleSignals({ status, direction, symbol }: SignalsQuery): SignalsResponse {
  const matching = examples.filter((s) => (!direction || s.direction === direction) && (!symbol || s.symbol === symbol));
  const inTab = (tab: SignalTab) => matching.filter((s) => tabOf(s.status) === tab);
  return {
    signals: status ? inTab(status) : matching,
    nextCursor: null,
    counts: { waiting: inTab("waiting").length, active: inTab("active").length, closed: inTab("closed").length },
    checkedAt: null,
  };
}
