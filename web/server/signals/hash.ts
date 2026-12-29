import { createHash } from "node:crypto";
import type { MarketCheck } from "./price-check";

export interface OpenPayload extends MarketCheck {
  symbol: string;
  direction: "long" | "short";
  entry: string;
  stop: string;
  targets: string[];
  reason: string;
}

export interface ClosePayload extends MarketCheck {
  exit: string;
  /** Round-trip fees as a fraction, for example "0.0015". */
  feesRate: string;
  /** Signed fraction after fees, for example "-0.021500". */
  resultAfterFees: string;
  note: string;
}

export type SignalPayload = OpenPayload | ClosePayload;

export interface LogEntry {
  sequence: number;
  kind: "open" | "close";
  signalId: string;
  payload: SignalPayload;
  createdAt: Date;
  previousHash: string | null;
  hash: string;
}

/** JSON with sorted keys, so the same content always gives the same text. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const parts = Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`);
    return `{${parts.join(",")}}`;
  }
  return JSON.stringify(value);
}

/** SHA-256 over the whole entry plus the previous entry's hash. Changing the format breaks old entries. */
export function hashEntry(entry: Omit<LogEntry, "hash">): string {
  const text = canonical({
    v: 1,
    sequence: entry.sequence,
    kind: entry.kind,
    signalId: entry.signalId,
    payload: entry.payload,
    createdAt: entry.createdAt.toISOString(),
    previousHash: entry.previousHash,
  });
  return createHash("sha256").update(text).digest("hex");
}

export type ChainCheck = { ok: true; entries: number; headHash: string | null } | { ok: false; brokenAt: number; reason: string };

/** Entries must be in sequence order. */
export function verifyChain(entries: LogEntry[]): ChainCheck {
  let previousHash: string | null = null;
  for (const [i, entry] of entries.entries()) {
    const expected = i + 1;
    if (entry.sequence !== expected) return { ok: false, brokenAt: expected, reason: "An entry is missing" };
    if (entry.previousHash !== previousHash)
      return { ok: false, brokenAt: expected, reason: "The link to the previous entry does not match" };
    if (hashEntry(entry) !== entry.hash)
      return { ok: false, brokenAt: expected, reason: "The content was changed after it was saved" };
    previousHash = entry.hash;
  }
  return { ok: true, entries: entries.length, headHash: previousHash };
}
