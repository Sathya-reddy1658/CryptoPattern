import type { FullSignal } from "@/lib/contracts";

/** The example trade from the scroll story, still running. Always shown with the "Example" label. */
export const exampleSignal = (reason: string): FullSignal => ({
  id: "example",
  example: true,
  symbol: "BTCUSDT",
  coin: "BTC",
  direction: "long",
  timeframe: "4h",
  pattern: "bull-flag",
  status: "active",
  createdAt: "2026-12-28T04:30:00.000Z",
  locked: false,
  entry: "60000",
  stop: "58800",
  targets: ["61200", "62400", "64200"],
  reason,
  expiresAt: "2026-12-30T04:30:00.000Z",
  marketPriceAtPost: null,
  currentStop: "58800",
  filledAt: "2026-12-28T05:30:00.000Z",
  fillPrice: "60000",
  closedAt: null,
  resultAfterFees: null,
  feesRate: 0.002,
  events: [],
});
