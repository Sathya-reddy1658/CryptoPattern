import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { plan } from "@/config/plan";
import { getDb } from "@/db/client";
import { journalTrades } from "@/db/schema";
import type { JournalResponse, JournalStatsResponse, JournalTrade } from "@/lib/contracts";
import { hasProAccess } from "../billing/access";
import { toCsv } from "../csv";
import { HttpError } from "../http";
import { lockUser } from "../lock";
import type { CurrentUser } from "../session";
import type { TradeInput } from "./input";
import { resultOf, statsOf } from "./result";

const PAGE = 50;
/** Not a plan limit. Far above real use: stops one account from filling the database. */
const SAFETY_LIMIT = 20_000;

type Row = typeof journalTrades.$inferSelect;

function toTrade(row: Row): JournalTrade {
  const { id, market, direction, entry, exit, stop, amount, fees, setup, mistakes, note, signalId, paper } = row;
  return {
    ...{ id, market, direction, entry, exit, stop, amount, fees, setup, mistakes, note, signalId, paper },
    ...resultOf(row),
    openedAt: row.openedAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const ofKind = (userId: string, paper: boolean) => and(eq(journalTrades.userId, userId), eq(journalTrades.paper, paper));
const count = (userId: string, paper: boolean) => getDb().$count(journalTrades, ofKind(userId, paper));
/** Real trades only. Paper trades have one limit for everyone. */
const limitFor = async (user: CurrentUser) => ((await hasProAccess(user)) ? null : plan.freeJournalTrades);

export interface Cursor {
  openedAt: Date;
  id: string;
}

export async function listTrades(user: CurrentUser, { cursor, paper }: { cursor?: Cursor; paper?: boolean }): Promise<JournalResponse> {
  const [rows, total, limit, paperTotal] = await Promise.all([
    getDb()
      .select()
      .from(journalTrades)
      .where(
        and(
          eq(journalTrades.userId, user.id),
          paper === undefined ? undefined : eq(journalTrades.paper, paper),
          cursor && sql`(${journalTrades.openedAt}, ${journalTrades.id}) < (${cursor.openedAt.toISOString()}::timestamptz, ${cursor.id}::uuid)`,
        ),
      )
      .orderBy(desc(journalTrades.openedAt), desc(journalTrades.id))
      .limit(PAGE + 1),
    count(user.id, false),
    limitFor(user),
    count(user.id, true),
  ]);
  const last = rows.length > PAGE ? rows[PAGE - 1] : null;
  return {
    trades: rows.slice(0, PAGE).map(toTrade),
    nextCursor: last && `${last.openedAt.getTime()}_${last.id}`,
    total,
    limit,
    canAdd: total < (limit ?? SAFETY_LIMIT),
    paper: { total: paperTotal, limit: plan.paperJournalTrades, canAdd: paperTotal < plan.paperJournalTrades },
  };
}

/**
 * Adds the trade, or replaces it if this person already has one with this id. Changing a trade is never limited,
 * except turning a paper trade into a real one or back: that takes a place on the other side.
 */
export async function saveTrade(user: CurrentUser, id: string, input: TradeInput): Promise<JournalTrade> {
  const limit = input.paper ? plan.paperJournalTrades : await limitFor(user);
  const row = await getDb().transaction(async (tx) => {
    await lockUser(tx, user.id);
    const mine = and(eq(journalTrades.userId, user.id), eq(journalTrades.id, id));
    const [existing] = await tx.select({ paper: journalTrades.paper }).from(journalTrades).where(mine);
    const takesPlace = existing?.paper !== input.paper;
    if (takesPlace && (await tx.$count(journalTrades, ofKind(user.id, input.paper))) >= (limit ?? SAFETY_LIMIT))
      throw new HttpError(
        409,
        "LIMIT_REACHED",
        limit === null
          ? "The journal is full."
          : input.paper
            ? `The journal holds ${limit} paper trades. Delete some to add more.`
            : `The free journal holds ${limit} trades. PRO has no limit.`,
      );
    if (existing) {
      const [changed] = await tx.update(journalTrades).set({ ...input, updatedAt: new Date() }).where(mine).returning();
      return changed;
    }
    const [added] = await tx.insert(journalTrades).values({ userId: user.id, id, ...input }).returning();
    return added;
  });
  return toTrade(row);
}

export async function deleteTrade(userId: string, id: string) {
  await getDb()
    .delete(journalTrades)
    .where(and(eq(journalTrades.userId, userId), eq(journalTrades.id, id)));
}

export async function allTrades(userId: string): Promise<JournalTrade[]> {
  const rows = await getDb()
    .select()
    .from(journalTrades)
    .where(eq(journalTrades.userId, userId))
    .orderBy(journalTrades.openedAt, journalTrades.id);
  return rows.map(toTrade);
}

export async function journalStats(userId: string, paper: boolean): Promise<JournalStatsResponse> {
  const rows = await getDb()
    .select()
    .from(journalTrades)
    .where(and(eq(journalTrades.userId, userId), eq(journalTrades.paper, paper), isNotNull(journalTrades.closedAt)))
    .orderBy(desc(journalTrades.openedAt));
  return statsOf(rows.map((r) => ({ ...r, ...resultOf(r), result: resultOf(r).result! })));
}

export async function journalCsv(userId: string): Promise<string> {
  const text = (v: string | number | null) => (v === null ? "" : String(v));
  const percent = (v: number | null) => (v === null ? "" : (v * 100).toFixed(2));
  return toCsv([
    ["market", "direction", "opened", "closed", "entry", "exit", "stop", "amount_inr", "fees_inr", "result_percent", "result_inr", "result_r", "setup", "mistakes", "note", "paper"],
    ...(await allTrades(userId)).map((t) => [
      t.market,
      t.direction,
      t.openedAt,
      text(t.closedAt),
      t.entry,
      text(t.exit),
      text(t.stop),
      text(t.amount),
      text(t.fees),
      percent(t.result),
      text(t.resultAmount),
      text(t.resultR),
      text(t.setup),
      t.mistakes.join(" "),
      text(t.note),
      t.paper ? "yes" : "no",
    ]),
  ]);
}
