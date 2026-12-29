import { desc, eq, sql } from "drizzle-orm";
import { plan as limits } from "@/config/plan";
import { getDb } from "@/db/client";
import { tradeBreakdowns } from "@/db/schema";
import type { Breakdown, BreakdownsResponse, FullBreakdown } from "@/lib/contracts";
import { audit } from "../audit";
import { HttpError } from "../http";
import { loadSignal, readEntries } from "../signals/log";
import { isFinished } from "../signals/state";
import { toFullSignal, type Viewer } from "../signals/view";

const PAGE = 20;
type Row = typeof tradeBreakdowns.$inferSelect;

export interface BreakdownText {
  title: string;
  plan: string;
  whatHappened: string;
  takeaway: string;
  lessonSlug: string | null;
}

const newest = [desc(tradeBreakdowns.publishedAt), desc(tradeBreakdowns.signalId)];

/** The ones everybody may read: the latest. */
async function freeIds(): Promise<Set<string>> {
  const rows = await getDb()
    .select({ id: tradeBreakdowns.signalId })
    .from(tradeBreakdowns)
    .orderBy(...newest)
    .limit(limits.freeBreakdowns);
  return new Set(rows.map((r) => r.id));
}

async function present(rows: Row[], viewer: Viewer): Promise<Breakdown[]> {
  const [entries, free] = await Promise.all([readEntries(rows.map((r) => r.signalId)), viewer.seesAll ? null : freeIds()]);
  return rows.map((row): Breakdown => {
    const signal = toFullSignal(entries.get(row.signalId)!);
    const { example, coin, direction, timeframe, pattern } = signal;
    const base = {
      signalId: row.signalId,
      example,
      coin,
      direction,
      timeframe,
      pattern,
      title: row.title,
      publishedAt: row.publishedAt.toISOString(),
    };
    if (free && !free.has(row.signalId)) return { ...base, locked: true };
    const { plan, whatHappened, takeaway, lessonSlug } = row;
    return { ...base, locked: false, signal, plan, whatHappened, takeaway, lessonSlug, updatedAt: row.updatedAt.toISOString() };
  });
}

export interface Cursor {
  publishedAt: Date;
  id: string;
}

export async function listBreakdowns(viewer: Viewer, cursor?: Cursor): Promise<BreakdownsResponse> {
  const rows = await getDb()
    .select()
    .from(tradeBreakdowns)
    .where(
      cursor &&
        sql`(${tradeBreakdowns.publishedAt}, ${tradeBreakdowns.signalId}) < (${cursor.publishedAt.toISOString()}::timestamptz, ${cursor.id}::uuid)`,
    )
    .orderBy(...newest)
    .limit(PAGE + 1);
  const last = rows.length > PAGE ? rows[PAGE - 1] : null;
  return {
    breakdowns: await present(rows.slice(0, PAGE), viewer),
    nextCursor: last && `${last.publishedAt.getTime()}_${last.signalId}`,
  };
}

export async function getBreakdown(signalId: string, viewer: Viewer): Promise<Breakdown | null> {
  const rows = await getDb().select().from(tradeBreakdowns).where(eq(tradeBreakdowns.signalId, signalId));
  return (await present(rows, viewer))[0] ?? null;
}

/** For the admin form. */
export async function ownBreakdown(signalId: string): Promise<FullBreakdown | null> {
  const found = await getBreakdown(signalId, { seesAll: true });
  return found && !found.locked ? found : null;
}

/** Adds or changes the breakdown of a finished signal. Changing keeps the first publishing date. */
export async function saveBreakdown(actor: string, signalId: string, text: BreakdownText) {
  const signal = await loadSignal(signalId);
  if (!signal) throw new HttpError(404, "NOT_FOUND", "This signal does not exist.");
  if (!isFinished(signal.state)) throw new HttpError(409, "BAD_REQUEST", "Write the breakdown after the signal has finished.");
  await getDb().transaction(async (tx) => {
    const now = new Date();
    await tx
      .insert(tradeBreakdowns)
      .values({ signalId, ...text, publishedAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: tradeBreakdowns.signalId, set: { ...text, updatedAt: now } });
    await audit(tx, actor, "breakdown.save", { signalId });
  });
}

export async function removeBreakdown(actor: string, signalId: string) {
  await getDb().transaction(async (tx) => {
    const gone = await tx.delete(tradeBreakdowns).where(eq(tradeBreakdowns.signalId, signalId)).returning({ id: tradeBreakdowns.signalId });
    if (gone.length > 0) await audit(tx, actor, "breakdown.remove", { signalId });
  });
}
