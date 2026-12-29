import { createHash } from "node:crypto";
import type { CandleInterval, SignalDirection, SignalEventKind } from "@/lib/contracts";

export type LogKind = SignalEventKind;

export interface CreatedPayload {
  symbol: string;
  direction: SignalDirection;
  timeframe: CandleInterval;
  pattern: string | null;
  entry: string;
  stop: string;
  targets: [string, string, string];
  reason: string;
  expiresAt: string;
  /** Live price fetched by the server when it was posted. */
  marketPrice: string | null;
  feesRate: string;
  example: boolean;
  /** Random text. Without it, a published hash could be used to guess the prices of a locked signal. */
  salt: string;
}

export interface EventPayload {
  /** Market time of the event. */
  at: string;
  price: string | null;
  /** Percent of the position closed: 0, 25, 50 or 100. */
  closedPercent: number;
  /** Set on the event that finishes a signal with a trade in it. */
  resultAfterFees: string | null;
  text: string | null;
  /** Size of the candle that showed it, or "live" for the owner's own actions. */
  seenOn: "1h" | "1m" | "1s" | "live";
  unclear: boolean;
  salt: string;
}

export type LogPayload = CreatedPayload | EventPayload;

export interface LogEntry {
  sequence: number;
  kind: LogKind;
  signalId: string;
  payload: LogPayload;
  /** When the server wrote it. */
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
    v: 2,
    sequence: entry.sequence,
    kind: entry.kind,
    signalId: entry.signalId,
    payload: entry.payload,
    createdAt: entry.createdAt.toISOString(),
    previousHash: entry.previousHash,
  });
  return createHash("sha256").update(text).digest("hex");
}

export type ChainCheck =
  | { ok: true; entries: number; headHash: string | null }
  | { ok: false; brokenAt: number; reason: string };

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
