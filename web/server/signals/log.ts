import { randomUUID } from "node:crypto";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { auditLog, signalLog } from "@/db/schema";
import type { Signal } from "@/lib/contracts";
import { audit } from "../audit";
import { HttpError } from "../http";
import { hashEntry, verifyChain, type ChainCheck, type ClosePayload, type LogEntry, type OpenPayload } from "./hash";
import { resultAfterFees } from "./result";

/** Any fixed number: whoever holds this lock is the only one adding to the log. */
const LOG_LOCK = 7_301_001;

async function append(tx: Db, entry: Pick<LogEntry, "kind" | "signalId" | "payload">) {
  const [last] = await tx
    .select({ sequence: signalLog.sequence, hash: signalLog.hash, createdAt: signalLog.createdAt })
    .from(signalLog)
    .orderBy(desc(signalLog.sequence))
    .limit(1);
  const unsigned = {
    ...entry,
    sequence: (last?.sequence ?? 0) + 1,
    previousHash: last?.hash ?? null,
    // The server's clock, never a time typed in by hand.
    createdAt: new Date(),
  };
  const row: LogEntry = { ...unsigned, hash: hashEntry(unsigned) };
  await tx.insert(signalLog).values(row);
  return row;
}

const lockLog = (tx: Db) => tx.execute(sql`select pg_advisory_xact_lock(${LOG_LOCK})`);

export function openSignal(actor: string, payload: OpenPayload): Promise<LogEntry> {
  return getDb().transaction(async (tx) => {
    await lockLog(tx);
    const row = await append(tx, { kind: "open", signalId: randomUUID(), payload });
    await audit(tx, actor, "signal.open", { sequence: row.sequence, signalId: row.signalId, hash: row.hash });
    return row;
  });
}

export function closeSignal(
  actor: string,
  signalId: string,
  close: Omit<ClosePayload, "resultAfterFees">,
): Promise<LogEntry> {
  return getDb().transaction(async (tx) => {
    await lockLog(tx);
    const entries = await tx.select().from(signalLog).where(eq(signalLog.signalId, signalId));
    const open = entries.find((e) => e.kind === "open");
    if (!open) throw new HttpError(404, "NOT_FOUND", "This call is not in the log.");
    if (entries.some((e) => e.kind === "close")) throw new HttpError(409, "BAD_REQUEST", "This call is already closed.");
    const { direction, entry } = open.payload as OpenPayload;
    const payload = { ...close, resultAfterFees: resultAfterFees(direction, entry, close.exit, close.feesRate) };
    const row = await append(tx, { kind: "close", signalId, payload });
    await audit(tx, actor, "signal.close", { sequence: row.sequence, signalId, hash: row.hash });
    return row;
  });
}

export function readLog(): Promise<LogEntry[]> {
  return getDb().select().from(signalLog).orderBy(asc(signalLog.sequence));
}

/**
 * Checks the chain, then compares its end with the audit log. The chain alone cannot show that the newest
 * entries were removed. Someone who can rewrite the whole database could still rebuild both, which is why
 * the latest hash should also be posted somewhere public (see docs/handover-backend.md).
 */
export async function checkLog(entries?: LogEntry[]): Promise<ChainCheck> {
  const log = entries ?? (await readLog());
  const result = verifyChain(log);
  if (!result.ok) return result;
  const [lastRecorded] = await getDb()
    .select({ detail: auditLog.detail })
    .from(auditLog)
    .where(inArray(auditLog.action, ["signal.open", "signal.close"]))
    .orderBy(desc(auditLog.id))
    .limit(1);
  if ((lastRecorded?.detail.hash ?? null) !== result.headHash)
    return { ok: false, brokenAt: log.length + 1, reason: "The newest entries do not match the audit log" };
  return result;
}

/** Every call in the order it was made, open ones included. */
export function toSignals(entries: LogEntry[]): Signal[] {
  const closes = new Map(entries.filter((e) => e.kind === "close").map((e) => [e.signalId, e]));
  return entries
    .filter((e) => e.kind === "open")
    .map((open) => {
      const base = {
        id: open.signalId,
        sequence: open.sequence,
        ...(open.payload as OpenPayload),
        createdAt: open.createdAt.toISOString(),
        previousHash: open.previousHash,
        hash: open.hash,
      };
      const close = closes.get(open.signalId);
      if (!close) return { ...base, status: "open" };
      const { exit, feesRate, resultAfterFees: result, note } = close.payload as ClosePayload;
      return {
        ...base,
        status: "closed",
        closedAt: close.createdAt.toISOString(),
        exit,
        feesRate,
        resultAfterFees: Number(result),
        closeNote: note,
        closeEntry: { sequence: close.sequence, previousHash: close.previousHash, hash: close.hash },
      };
    });
}
