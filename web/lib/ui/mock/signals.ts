import type { LoggedSignal } from "../backend-types";

/**
 * Layout samples only. These are not trades anyone made.
 * The page prints a "sample rows" notice whenever this file is used.
 */
const afterMerge = { feesRate: "0.002", closeEntry: { sequence: 0, previousHash: null, hash: "0000sample" } };

export const sampleSignals: LoggedSignal[] = [
    { id: "s1", sequence: 1, symbol: "SAMPLE-A", direction: "long", entry: "100.00", stop: "96.00", targets: ["108.00"], reason: "Sample reason text, to check how a long sentence wraps on a small phone.", createdAt: "2026-01-01T04:30:00Z", previousHash: null, hash: "0000sample0001", status: "closed", closedAt: "2026-01-02T04:30:00Z", exit: "96.00", resultAfterFees: -0.042, ...afterMerge, closeNote: "Sample closing note." },
    { id: "s2", sequence: 2, symbol: "SAMPLE-B", direction: "short", entry: "50.00", stop: "52.00", targets: ["47.00", "45.00"], reason: "Sample reason text.", createdAt: "2026-01-03T04:30:00Z", previousHash: "0000sample0001", hash: "0000sample0002", status: "closed", closedAt: "2026-01-04T04:30:00Z", exit: "47.00", resultAfterFees: 0.058, ...afterMerge, closeNote: "" },
    { id: "s3", sequence: 3, symbol: "SAMPLE-A", direction: "long", entry: "101.00", stop: "97.00", targets: ["110.00"], reason: "Sample reason text.", createdAt: "2026-01-05T04:30:00Z", previousHash: "0000sample0002", hash: "0000sample0003", status: "open" },
];
