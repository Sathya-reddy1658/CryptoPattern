import { and, count, desc, eq, inArray, lt, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { signals } from "@/db/schema";
import type { FullSignal, LockedSignal, Signal, SignalEvent, SignalsQuery, SignalsResponse, SignalTab } from "@/lib/contracts";
import { mfaState } from "../admin/mfa";
import { hasPro } from "../billing/entitlements";
import { coinOf } from "../market/symbols";
import type { CurrentUser } from "../session";
import { getSetting } from "../settings";
import type { CreatedPayload, EventPayload, LogEntry } from "./hash";
import { readEntries, type SignalRow } from "./log";
import { FINISHED_STATUSES, foldEntries, isFinished, OPEN_STATUSES, RUNNING_STATUSES } from "./state";

const PAGE = 20;

export const TAB_STATUSES = {
  waiting: ["waiting"],
  active: [...RUNNING_STATUSES],
  closed: [...FINISHED_STATUSES],
} as const satisfies Record<SignalTab, readonly SignalRow["status"][]>;

function toEvent(entry: LogEntry): SignalEvent {
  const base = {
    kind: entry.kind,
    recordedAt: entry.createdAt.toISOString(),
    sequence: entry.sequence,
    previousHash: entry.previousHash,
    hash: entry.hash,
  };
  if (entry.kind === "created")
    return { ...base, at: base.recordedAt, price: null, closedShare: 0, text: null, unclear: false };
  const { at, price, closedPercent, text, unclear } = entry.payload as EventPayload;
  return { ...base, at, price, closedShare: closedPercent / 100, text, unclear };
}

function publicBase(id: string, plan: CreatedPayload, status: SignalRow["status"], createdAt: Date) {
  const { example, symbol, direction, timeframe, pattern } = plan;
  return { id, example, symbol, coin: coinOf(symbol), direction, timeframe, pattern, status, createdAt: createdAt.toISOString() };
}

/** Builds the full public form from the log itself, so what people see is exactly what was recorded. */
export function toFullSignal(entries: LogEntry[]): FullSignal {
  const [created] = entries;
  const state = foldEntries(entries);
  const { plan } = state;
  const events = entries.map(toEvent);
  return {
    ...publicBase(created.signalId, plan, state.status, created.createdAt),
    locked: false,
    entry: plan.entry,
    stop: plan.stop,
    targets: plan.targets,
    reason: plan.reason,
    expiresAt: plan.expiresAt,
    marketPriceAtPost: plan.marketPrice,
    currentStop: state.currentStop,
    filledAt: events.find((e) => e.kind === "entry")?.at ?? null,
    fillPrice: state.fillPrice,
    closedAt: state.finishedAt,
    resultAfterFees: state.result === null ? null : Number(state.result),
    feesRate: Number(plan.feesRate),
    events,
  };
}

/** Lists each allowed field by name, so a field added later stays hidden until someone decides otherwise. */
export function toLockedSignal(entries: LogEntry[]): LockedSignal {
  const state = foldEntries(entries);
  return { ...publicBase(entries[0].signalId, state.plan, state.status, entries[0].createdAt), locked: true };
}

export interface Viewer {
  /** Admins with two-step login done, and people with PRO. */
  seesAll: boolean;
}

export async function viewerFor(user: CurrentUser | null): Promise<Viewer> {
  if (!user) return { seesAll: false };
  if (await hasPro(user.id)) return { seesAll: true };
  return { seesAll: user.role === "admin" && (await mfaState(user)) === "verified" };
}

/**
 * The open signals a free visitor may see: the oldest ones. Newest-first would take a signal away from
 * someone in the middle of following it each time a new one is posted.
 */
async function freeOpenIds(): Promise<Set<string>> {
  const limit = await getSetting("free_active_signals");
  const rows = await getDb()
    .select({ id: signals.id })
    .from(signals)
    .where(inArray(signals.status, [...OPEN_STATUSES]))
    .orderBy(signals.sequence)
    .limit(limit);
  return new Set(rows.map((r) => r.id));
}

async function present(ids: string[], viewer: Viewer): Promise<Signal[]> {
  const [entries, free] = await Promise.all([readEntries(ids), viewer.seesAll ? new Set<string>() : freeOpenIds()]);
  return ids.map((id) => {
    const list = entries.get(id)!;
    // Decided from the log just read, not from the list, so a signal that closed a moment ago is judged as it is now.
    const mayView = viewer.seesAll || free.has(id) || isFinished(foldEntries(list));
    return mayView ? toFullSignal(list) : toLockedSignal(list);
  });
}

export async function listSignals(
  { status, symbol, direction, cursor }: Omit<SignalsQuery, "cursor"> & { cursor?: number },
  viewer: Viewer,
): Promise<Omit<SignalsResponse, "checkedAt">> {
  const db = getDb();
  const filters: (SQL | undefined)[] = [
    symbol ? eq(signals.symbol, symbol) : undefined,
    direction ? eq(signals.direction, direction) : undefined,
  ];
  const [rows, totals] = await Promise.all([
    db
      .select({ id: signals.id, sequence: signals.sequence })
      .from(signals)
      .where(
        and(
          ...filters,
          status ? inArray(signals.status, [...TAB_STATUSES[status]]) : undefined,
          cursor ? lt(signals.sequence, cursor) : undefined,
        ),
      )
      .orderBy(desc(signals.sequence))
      .limit(PAGE + 1),
    db.select({ status: signals.status, total: count() }).from(signals).where(and(...filters)).groupBy(signals.status),
  ]);
  const page = rows.slice(0, PAGE);
  const inTab = (tab: SignalTab) =>
    totals.filter((t) => (TAB_STATUSES[tab] as readonly string[]).includes(t.status)).reduce((sum, t) => sum + t.total, 0);
  return {
    signals: await present(page.map((r) => r.id), viewer),
    nextCursor: rows.length > PAGE ? String(page[PAGE - 1].sequence) : null,
    counts: { waiting: inTab("waiting"), active: inTab("active"), closed: inTab("closed") },
  };
}

export async function getSignal(id: string, viewer: Viewer): Promise<Signal | null> {
  const [row] = await getDb().select({ id: signals.id }).from(signals).where(eq(signals.id, id));
  return row ? (await present([id], viewer))[0] : null;
}
