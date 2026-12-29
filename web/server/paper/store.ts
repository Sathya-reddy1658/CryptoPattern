import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { journalTrades, paperAccounts, paperFills, paperTrades } from "@/db/schema";
import type { PaperExport, PaperTrade } from "@/lib/contracts";
import { START_BALANCE } from "@/lib/paper/rules";

/** A trade and the version of it that is saved. 0 means it is not saved yet. */
export interface Saved {
  trade: PaperTrade;
  revision: number;
}

export class Outdated extends Error {}

const iso = (d: Date | null) => d?.toISOString() ?? null;
const date = (s: string | null) => (s === null ? null : new Date(s));

/** Reads trades with their fills. Every query is limited to one person. */
export async function readTrades(db: Db, userId: string, filter?: SQL, limit?: number): Promise<Saved[]> {
  const query = db
    .select()
    .from(paperTrades)
    .where(and(eq(paperTrades.userId, userId), filter))
    .orderBy(desc(paperTrades.closedAt), desc(paperTrades.id));
  const rows = await (limit ? query.limit(limit) : query);
  if (rows.length === 0) return [];
  const fills = await db
    .select()
    .from(paperFills)
    .where(and(eq(paperFills.userId, userId), filter && inArray(paperFills.tradeId, rows.map((r) => r.id))))
    .orderBy(asc(paperFills.tradeId), asc(paperFills.number));
  const byTrade = Map.groupBy(fills, (f) => f.tradeId);
  return rows.map(({ userId: _, revision, ...row }) => ({
    revision,
    trade: {
      ...row,
      createdAt: row.createdAt.toISOString(),
      openedAt: iso(row.openedAt),
      closedAt: iso(row.closedAt),
      fills: (byTrade.get(row.id) ?? []).map(({ userId: _u, tradeId: _t, ...f }) => ({ ...f, at: f.at.toISOString() })),
    },
  }));
}

const isActiveRow = inArray(paperTrades.status, ["pending", "open"]);
export const readActive = (db: Db, userId: string) => readTrades(db, userId, isActiveRow);
export const readOne = async (db: Db, userId: string, id: string) => (await readTrades(db, userId, eq(paperTrades.id, id)))[0] ?? null;

/** Saves a trade only if nobody changed it since it was read. Call it inside a transaction that holds the person's lock. */
export async function saveTrade(db: Db, userId: string, { trade, revision }: Saved) {
  const { fills, ...rest } = trade;
  const row = { ...rest, createdAt: new Date(trade.createdAt), openedAt: date(trade.openedAt), closedAt: date(trade.closedAt), revision: revision + 1 };
  const done =
    revision === 0
      ? await db.insert(paperTrades).values({ userId, ...row }).onConflictDoNothing().returning({ id: paperTrades.id })
      : await db
          .update(paperTrades)
          .set(row)
          .where(and(eq(paperTrades.userId, userId), eq(paperTrades.id, trade.id), eq(paperTrades.revision, revision)))
          .returning({ id: paperTrades.id });
  if (done.length === 0) throw new Outdated();
  if (fills.length > 0)
    await db
      .insert(paperFills)
      .values(fills.map((f) => ({ userId, tradeId: trade.id, ...f, at: new Date(f.at) })))
      .onConflictDoNothing({ target: [paperFills.userId, paperFills.tradeId, paperFills.number] });
}

export async function readAccount(db: Db, userId: string) {
  const [row] = await db.select().from(paperAccounts).where(eq(paperAccounts.userId, userId));
  return row ?? null;
}

export async function openAccount(db: Db, userId: string, startedAt: Date) {
  await db.insert(paperAccounts).values({ userId, startedAt }).onConflictDoNothing();
}

export async function resetAccount(db: Db, userId: string) {
  await db.delete(paperTrades).where(eq(paperTrades.userId, userId));
  const startedAt = new Date();
  await db.insert(paperAccounts).values({ userId, startedAt }).onConflictDoUpdate({ target: paperAccounts.userId, set: { startedAt } });
}

export interface HistoryCursor {
  closedAt: Date;
  id: string;
}

export const readHistory = (userId: string, cursor: HistoryCursor | undefined, limit: number) =>
  readTrades(
    getDb(),
    userId,
    and(
      inArray(paperTrades.status, ["closed", "cancelled"]),
      cursor && sql`(${paperTrades.closedAt}, ${paperTrades.id}) < (${cursor.closedAt.toISOString()}::timestamptz, ${cursor.id}::uuid)`,
    ),
    limit,
  );

/** Which of these are already in the person's journal, so sending one again cannot wipe the notes they wrote there. */
export async function inJournal(userId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await getDb()
    .select({ id: journalTrades.id })
    .from(journalTrades)
    .where(and(eq(journalTrades.userId, userId), eq(journalTrades.paper, true), inArray(journalTrades.id, ids)));
  return rows.map((r) => r.id);
}

/** For the account export. */
export async function exportPaper(userId: string): Promise<PaperExport | null> {
  const db = getDb();
  const account = await readAccount(db, userId);
  if (!account) return null;
  const trades = await readTrades(db, userId);
  return { startBalance: START_BALANCE, startedAt: account.startedAt.toISOString(), trades: trades.map((t) => t.trade) };
}
