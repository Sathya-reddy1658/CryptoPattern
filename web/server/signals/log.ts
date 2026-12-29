import { randomBytes } from "node:crypto";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { auditLog, signalLog, signals } from "@/db/schema";
import { audit } from "../audit";
import { HttpError } from "../http";
import { hashEntry, verifyChain, type ChainCheck, type CreatedPayload, type EventPayload, type LogEntry } from "./hash";
import { foldEntries, type NewEvent, type SignalState } from "./state";

/** Any fixed number: whoever holds this lock is the only one adding to the log. */
const LOG_LOCK = 7_301_001;

export type SignalRow = typeof signals.$inferSelect;

const salt = () => randomBytes(16).toString("base64url");
const lockLog = (tx: Db) => tx.execute(sql`select pg_advisory_xact_lock(${LOG_LOCK})`);

async function append(tx: Db, actor: string, entry: Pick<LogEntry, "kind" | "signalId" | "payload">, createdAt = new Date()) {
  const [last] = await tx
    .select({ sequence: signalLog.sequence, hash: signalLog.hash })
    .from(signalLog)
    .orderBy(desc(signalLog.sequence))
    .limit(1);
  // The time is the server's clock, never typed in. Only the sample data command passes another one.
  const unsigned = { ...entry, sequence: (last?.sequence ?? 0) + 1, previousHash: last?.hash ?? null, createdAt };
  const row: LogEntry = { ...unsigned, hash: hashEntry(unsigned) };
  await tx.insert(signalLog).values(row);
  await audit(tx, actor, `signal.${row.kind}`, { sequence: row.sequence, signalId: row.signalId, hash: row.hash });
  return row;
}

const entriesOf = (db: Db, signalId: string): Promise<LogEntry[]> =>
  db.select().from(signalLog).where(eq(signalLog.signalId, signalId)).orderBy(asc(signalLog.sequence));

/**
 * Saves a new signal. `id` is made by the form, so tapping "Post" twice saves one signal, not two.
 * Returns false if it was already saved.
 */
export function createSignal(
  actor: string,
  id: string,
  plan: Omit<CreatedPayload, "salt">,
  createdAt?: Date,
): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    await lockLog(tx);
    const [existing] = await tx.select({ id: signals.id }).from(signals).where(eq(signals.id, id));
    if (existing) return false;
    const row = await append(tx, actor, { kind: "created", signalId: id, payload: { ...plan, salt: salt() } }, createdAt);
    await tx.insert(signals).values({
      id,
      sequence: row.sequence,
      example: plan.example,
      symbol: plan.symbol,
      direction: plan.direction,
      status: "waiting",
      referencePrice: plan.marketPrice,
      // Tracking starts at the next whole second.
      checkedUntil: new Date(Math.ceil(row.createdAt.getTime() / 1000) * 1000),
    });
    return true;
  });
}

export interface Loaded {
  row: SignalRow;
  state: SignalState;
}

export async function loadSignal(id: string, db: Db = getDb()): Promise<Loaded | null> {
  const [row] = await db.select().from(signals).where(eq(signals.id, id));
  return row ? { row, state: foldEntries(await entriesOf(db, id)) } : null;
}

/**
 * Saves what a tracking run found. If another run got there first, nothing is written and the answer is false:
 * that run saw the same candles, so nothing is lost.
 */
export function saveProgress(
  before: SignalRow,
  found: { events: NewEvent[]; checkedUntil: Date; referencePrice: string | null },
  actor = "tracker",
): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    if (found.events.length > 0) await lockLog(tx);
    const [now] = await tx.select().from(signals).where(eq(signals.id, before.id)).for("update");
    if (!now || now.status !== before.status || now.checkedUntil.getTime() !== before.checkedUntil.getTime()) return false;
    for (const { kind, ...event } of found.events)
      await append(tx, actor, { kind, signalId: before.id, payload: { ...event, salt: salt() } });
    const status = found.events.length > 0 ? foldEntries(await entriesOf(tx, before.id)).status : now.status;
    await tx
      .update(signals)
      .set({ status, checkedUntil: found.checkedUntil, referencePrice: found.referencePrice })
      .where(eq(signals.id, before.id));
    return true;
  });
}

export function addNote(actor: string, signalId: string, text: string) {
  return getDb().transaction(async (tx) => {
    await lockLog(tx);
    const [row] = await tx.select({ id: signals.id }).from(signals).where(eq(signals.id, signalId));
    if (!row) throw new HttpError(404, "NOT_FOUND", "This signal does not exist.");
    const at = new Date().toISOString();
    const payload: EventPayload = {
      at,
      price: null,
      closedPercent: 0,
      resultAfterFees: null,
      text,
      seenOn: "live",
      unclear: false,
      salt: salt(),
    };
    await append(tx, actor, { kind: "note", signalId, payload });
  });
}

export function readLog(): Promise<LogEntry[]> {
  return getDb().select().from(signalLog).orderBy(asc(signalLog.sequence));
}

/** Log entries per signal, for the signals asked for. */
export async function readEntries(ids: string[]): Promise<Map<string, LogEntry[]>> {
  if (ids.length === 0) return new Map();
  const rows: LogEntry[] = await getDb()
    .select()
    .from(signalLog)
    .where(inArray(signalLog.signalId, ids))
    .orderBy(asc(signalLog.sequence));
  return Map.groupBy(rows, (e) => e.signalId);
}

/**
 * Checks the chain, that its end matches the audit log (the chain alone cannot show that the newest entries
 * were removed), and that the signals table agrees with it, so no signal can be hidden or shown wrongly.
 * Someone who can rewrite the whole database could still rebuild everything, which is why the latest hash
 * should also be posted somewhere public (see docs/handover-backend.md).
 */
export async function checkLog(entries?: LogEntry[]): Promise<ChainCheck> {
  // One snapshot, so a signal saved between the reads does not look like a problem.
  const { log, lastHash, rows } = await getDb().transaction(
    async (tx) => {
      const log: LogEntry[] = entries ?? (await tx.select().from(signalLog).orderBy(asc(signalLog.sequence)));
      const [last] = await tx
        .select({ detail: auditLog.detail })
        .from(auditLog)
        .where(sql`${auditLog.action} like 'signal.%'`)
        .orderBy(desc(auditLog.id))
        .limit(1);
      return { log, lastHash: last?.detail.hash ?? null, rows: await tx.select().from(signals) };
    },
    { isolationLevel: "repeatable read" },
  );
  const result = verifyChain(log);
  if (!result.ok) return result;
  if (lastHash !== result.headHash)
    return { ok: false, brokenAt: log.length + 1, reason: "The newest entries do not match the audit log" };
  const bySignal = Map.groupBy(log, (e) => e.signalId);
  for (const [id, list] of bySignal) {
    const row = rows.find((r) => r.id === id);
    if (!row || row.status !== foldEntries(list).status || row.sequence !== list[0].sequence)
      return { ok: false, brokenAt: list[0].sequence, reason: "The signals list does not match the log" };
  }
  if (rows.length !== bySignal.size)
    return { ok: false, brokenAt: log.length + 1, reason: "The signals list has a signal that is not in the log" };
  return result;
}
