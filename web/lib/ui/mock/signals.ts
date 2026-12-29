import type { LoggedSignal } from "../backend-types";

/**
 * Layout samples only. These are not trades anyone made.
 * The page prints a "sample rows" notice whenever this file is used.
 */
export const sampleSignals: LoggedSignal[] = [
  { priceCheck: "near-market", id: "s1", sequence: 1, symbol: "SAMPLE-A", direction: "long", entry: "100.00", stop: "96.00", targets: ["108.00"], reason: "Sample reason text, to check how a long sentence wraps on a small phone.", createdAt: "2026-01-01T04:30:00Z", hash: "0000sample0001", status: "closed", exit: "96.00", resultAfterFees: -0.042, exitPriceCheck: "near-market", closeEntry: { sequence: 2, hash: "0000sample0002" }, closeNote: "Sample closing note." },
  { priceCheck: "near-market", id: "s2", sequence: 3, symbol: "SAMPLE-B", direction: "short", entry: "50.00", stop: "52.00", targets: ["47.00", "45.00"], reason: "Sample reason text.", createdAt: "2026-01-03T04:30:00Z", hash: "0000sample0003", status: "closed", exit: "47.00", resultAfterFees: 0.058, exitPriceCheck: "not-verified", closeEntry: { sequence: 4, hash: "0000sample0004" }, closeNote: "" },
  { priceCheck: "near-market", id: "s3", sequence: 5, symbol: "SAMPLE-A", direction: "long", entry: "101.00", stop: "97.00", targets: ["110.00"], reason: "Sample reason text.", createdAt: "2026-01-05T04:30:00Z", hash: "0000sample0005", status: "open" },
];
