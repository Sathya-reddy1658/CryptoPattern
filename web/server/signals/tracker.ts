import { waitUntil } from "@vercel/functions";
import { asc, inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { signals } from "@/db/schema";
import type { Candle } from "@/lib/contracts";
import { sendSignalEmails } from "../alerts/send";
import { HttpError } from "../http";
import { claimJob, finishJob, lastFinished } from "../jobs";
import { EXCHANGE_MAX_CANDLES, fetchCandles, fetchLivePrice, type ExchangeInterval } from "../market/exchange";
import { plain, tradeResult } from "./decimal";
import { advance, type CandleSource } from "./engine";
import { loadSignal, saveProgress, type Loaded } from "./log";
import { isFinished, OPEN_STATUSES, type NewEvent } from "./state";

/*
 * Keeps signals up to date with the market. Results come only from past candles, so it does not matter when this
 * runs: after an hour, or three days, asleep it finds the same events at the same times.
 *
 * It runs (1) when someone uses the site, at most once a minute, (2) once a day by Vercel's free cron, and
 * (3) whenever /api/cron/track is called with CRON_SECRET, which any scheduler can do.
 */
const JOB = "track-signals";
const EVERY_SECONDS = 60;
/** Candles need a moment to become final. */
const SETTLE_MS = 5_000;
const STEP_MS: Partial<Record<ExchangeInterval, number>> = { "1h": 3_600_000, "1m": 60_000, "1s": 1_000 };

/** Reads candles from the exchange. Signals on the same coin share the answers within one run. */
export function exchangeSource(symbol: string, cache = new Map<string, Promise<Candle[]>>()): CandleSource {
  const load = (interval: ExchangeInterval, from: number, to: number) => {
    const key = `${symbol}|${interval}|${from}|${to}`;
    const known = cache.get(key);
    if (known) return known;
    const fresh = (async () => {
      const all: Candle[] = [];
      const page = EXCHANGE_MAX_CANDLES * STEP_MS[interval]!;
      for (let start = from; start < to; start += page)
        all.push(...(await fetchCandles(symbol, interval, start, Math.min(to, start + page))));
      return all;
    })();
    cache.set(key, fresh);
    return fresh;
  };
  return {
    range: load,
    next: async (interval, from) => (await fetchCandles(symbol, interval, from, undefined, 1))[0] ?? null,
  };
}

async function track({ row, state }: Loaded, to: number, source: CandleSource) {
  const from = row.checkedUntil.getTime();
  if (isFinished(state) || from >= to) return true;
  const reference = row.referencePrice === null ? null : Number(row.referencePrice);
  const found = await advance(state, reference, from, to, source);
  return saveProgress(row, {
    events: found.events,
    checkedUntil: new Date(found.checkedUntil),
    referencePrice: found.reference === null ? null : (row.referencePrice ?? plain(found.reference)),
  });
}

export interface TrackReport {
  checked: number;
  failed: number;
}

/** Checks every open signal up to the last finished minute. One failing coin does not stop the others. */
export async function trackAll(now = Date.now()): Promise<TrackReport> {
  const open = await getDb()
    .select({ id: signals.id, symbol: signals.symbol })
    .from(signals)
    .where(inArray(signals.status, [...OPEN_STATUSES]))
    .orderBy(asc(signals.checkedUntil));
  const to = Math.floor((now - SETTLE_MS) / 60_000) * 60_000;
  const cache = new Map<string, Promise<Candle[]>>();
  const report: TrackReport = { checked: 0, failed: 0 };
  const queue = [...open];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      try {
        const loaded = await loadSignal(next.id);
        if (loaded) await track(loaded, to, exchangeSource(next.symbol, cache));
        report.checked++;
      } catch (error) {
        report.failed++;
        console.error(`Signal ${next.id} was not checked and will be tried again:`, error);
      }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (report.failed === 0) await finishJob(JOB);
  return report;
}

export const lastChecked = () => lastFinished(JOB);

/**
 * Called by the public pages. Starts a check if the last one is over a minute old, without holding up the page.
 * If nobody has visited for a while, it waits a little so the first visitor does not see old statuses.
 */
export async function keepFresh() {
  if (!(await claimJob(JOB, EVERY_SECONDS))) return;
  const last = await lastChecked();
  const run = trackAll().catch((error: unknown) => console.error("Tracking failed:", error));
  const emails = run.then(sendSignalEmails).catch((error: unknown) => console.error("Signal emails failed:", error));
  waitUntil(emails);
  if (!last || Date.now() - last.getTime() > 3 * EVERY_SECONDS * 1000)
    await Promise.race([run, new Promise((done) => setTimeout(done, 2_500))]);
}

/** Brings one signal up to this very second, so an action by the owner cannot skip a stop or target just before it. */
async function catchUp(id: string): Promise<Loaded> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const loaded = await loadSignal(id);
    if (!loaded) throw new HttpError(404, "NOT_FOUND", "This signal does not exist.");
    const to = Math.floor((Date.now() - 2_000) / 1000) * 1000;
    if (await track(loaded, to, exchangeSource(loaded.row.symbol))) return (await loadSignal(id))!;
  }
  throw new HttpError(409, "BAD_REQUEST", "The signal is being updated. Please try again.");
}

async function ownerEvent(actor: string, loaded: Loaded, event: Omit<NewEvent, "seenOn" | "unclear">) {
  const { row } = loaded;
  const saved = await saveProgress(
    row,
    {
      events: [{ ...event, seenOn: "live", unclear: false }],
      checkedUntil: row.checkedUntil,
      referencePrice: row.referencePrice,
    },
    actor,
  );
  if (!saved) throw new HttpError(409, "BAD_REQUEST", "The signal changed a moment ago. Look at it again first.");
}

export async function cancelSignal(actor: string, id: string, text: string) {
  const loaded = await catchUp(id);
  if (loaded.state.status !== "waiting")
    throw new HttpError(409, "BAD_REQUEST", `Only a waiting signal can be cancelled. This one is now: ${loaded.state.status}.`);
  const at = new Date().toISOString();
  await ownerEvent(actor, loaded, { kind: "cancelled", at, price: null, closedPercent: 0, resultAfterFees: null, text });
}

/** Closes the rest at the live market price. The price comes from the exchange and cannot be typed. */
export async function closeSignalEarly(actor: string, id: string, text: string) {
  const loaded = await catchUp(id);
  const { state, row } = loaded;
  if (isFinished(state) || state.status === "waiting")
    throw new HttpError(409, "BAD_REQUEST", `Only a running signal can be closed. This one is now: ${state.status}.`);
  const price = await fetchLivePrice(row.symbol);
  if (price === null)
    throw new HttpError(502, "MARKET_DATA_UNAVAILABLE", "The live price is not available, so nothing was closed. Please try again.");
  const fills = [...state.fills, { percent: state.remaining, price }];
  await ownerEvent(actor, loaded, {
    kind: "closed_early",
    at: new Date().toISOString(),
    price,
    closedPercent: state.remaining,
    resultAfterFees: tradeResult(state.plan.direction, state.fillPrice!, fills, state.plan.feesRate),
    text,
  });
}
