import { getDb, type Db } from "@/db/client";
import { paperAccounts } from "@/db/schema";
import type {
  Candle,
  PaperEditRequest,
  PaperGuestTrade,
  PaperImportResponse,
  PaperOrderInput,
  PaperResponse,
  PaperTrade,
} from "@/lib/contracts";
import { accountOf, checkBalance } from "@/lib/paper/account";
import { dec, ZERO } from "@/lib/paper/decimal";
import { cancelTrade, closeTrade, editTrade, followTrade, isActive, placeTrade, reserveFor, type Now } from "@/lib/paper/engine";
import { replayTrade } from "@/lib/paper/replay";
import { MAX_ACTIVE, MAX_TRADES, SETTLE_MS, START_BALANCE } from "@/lib/paper/rules";
import { isEnabled } from "../flags";
import { HttpError } from "../http";
import { lockUser } from "../lock";
import { fetchLivePrice } from "../market/exchange";
import { paperSource } from "./candles";
import { inJournal, openAccount, Outdated, readAccount, readActive, readOne, readTrades, resetAccount, saveTrade, type Saved } from "./store";

/*
 * Paper trading for signed-in people. The rules are in lib/paper/engine.ts; this file reads prices and saves.
 *
 * Nothing runs in the background, so it works on hosting without permanent connections. A trade is brought up to date
 * from past candles whenever its owner looks at it, and the result does not depend on when that is.
 *
 * Every change follows the same three steps: bring the trade up to date, ask the exchange for the price, then lock the
 * person's rows and save only if nothing changed in the meantime. If something did, it starts again.
 */

const noPrice = () =>
  new HttpError(502, "MARKET_DATA_UNAVAILABLE", "The live price is not available, so nothing was changed. Please try again.");
const notFound = () => new HttpError(404, "NOT_FOUND", "This trade does not exist.");

async function priceNow(symbol: string): Promise<Now> {
  const market = await fetchLivePrice(symbol);
  if (market === null) throw noPrice();
  return { market, at: Date.now() };
}

/** Follows trades to a few seconds ago. Trades on the same coin share what was read. */
async function follow(list: Saved[], to = Date.now() - SETTLE_MS) {
  const recent = new Map<string, Promise<Candle[]>>();
  let complete = true;
  const followed = await Promise.all(
    list.map(async (saved) => {
      try {
        const trade = await followTrade(saved.trade, to, paperSource(saved.trade.symbol, recent));
        return { ...saved, trade };
      } catch (error) {
        console.error(`Paper trade ${saved.trade.id} was not checked and will be tried again:`, error);
        complete = false;
        return saved;
      }
    }),
  );
  return { followed, complete };
}

/** Saves progress. A trade someone else changed a moment ago is left alone: the next look brings it up to date. */
async function bringUpToDate(userId: string): Promise<boolean> {
  const active = await readActive(getDb(), userId);
  if (active.length === 0) return true;
  // Switched off means nothing is saved at all. The next look after that works it out from past prices, with the same result.
  if (!(await isEnabled("paper_saves"))) return false;
  const { followed, complete } = await follow(active);
  const moved = followed.filter((f, i) => f.trade !== active[i].trade);
  if (moved.length > 0)
    await getDb().transaction(async (tx) => {
      await lockUser(tx, userId);
      for (const f of moved)
        await saveTrade(tx, userId, f).catch((error: unknown) => {
          if (!(error instanceof Outdated)) throw error;
        });
    });
  return complete;
}

async function view(userId: string, upToDate: boolean): Promise<PaperResponse> {
  const [account, saved] = await Promise.all([readAccount(getDb(), userId), readTrades(getDb(), userId)]);
  const now = Date.now();
  const shown = accountOf(saved.map((s) => s.trade), (account?.startedAt ?? new Date(now)).toISOString());
  return { account: shown, upToDate, now, guestImported: account?.guestImportedAt != null, inJournal: await inJournal(userId, shown.recent.map((t) => t.id)) };
}

export const getPaper = async (userId: string) => view(userId, await bringUpToDate(userId));

/** Runs a change again if another tab or device changed the same trade in between. */
async function retry<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++)
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof Outdated)) throw error;
      if (attempt === 5) throw new HttpError(409, "BAD_REQUEST", "This trade is being changed somewhere else. Please try again.");
    }
}

const locked = <T>(userId: string, run: (tx: Db) => Promise<T>) =>
  getDb().transaction(async (tx) => {
    await lockUser(tx, userId);
    return run(tx);
  });

export async function openPaperTrade(userId: string, id: string, order: PaperOrderInput): Promise<PaperResponse> {
  if (!(await readOne(getDb(), userId, id))) {
    // First, so money freed by a stop or lost in a liquidation a moment ago is counted.
    if (!(await bringUpToDate(userId))) throw noPrice();
    const trade = placeTrade(id, order, await priceNow(order.symbol));
    await locked(userId, async (tx) => {
      const all = (await readTrades(tx, userId)).map((s) => s.trade);
      // The same order sent twice: the first one counts.
      if (all.some((t) => t.id === id)) return;
      if (all.filter(isActive).length >= MAX_ACTIVE)
        throw new HttpError(409, "LIMIT_REACHED", `At most ${MAX_ACTIVE} open trades and waiting orders at a time.`);
      if (all.length >= MAX_TRADES) throw new HttpError(409, "LIMIT_REACHED", `An account holds ${MAX_TRADES} trades. Reset it to go on.`);
      checkBalance(all, order.margin, order.leverage);
      await openAccount(tx, userId, new Date(trade.createdAt));
      await saveTrade(tx, userId, { trade, revision: 0 });
    });
  }
  return view(userId, true);
}

/** Brings one trade up to date, applies the change and saves both together. */
async function change(userId: string, id: string, needsPrice: boolean, apply: (t: PaperTrade, now: Now) => PaperTrade) {
  await retry(async () => {
    const saved = await readOne(getDb(), userId, id);
    if (!saved) throw notFound();
    const { followed, complete } = await follow([saved], Date.now() - 1_000);
    if (!complete) throw noPrice();
    const now = needsPrice && isActive(followed[0].trade) ? await priceNow(saved.trade.symbol) : { market: "0", at: Date.now() };
    let trade: PaperTrade;
    try {
      trade = apply(followed[0].trade, now);
    } catch (error) {
      // The change came too late, for example after the stop. What happened first is still saved.
      if (followed[0].trade !== saved.trade) await locked(userId, (tx) => saveTrade(tx, userId, followed[0]));
      throw error;
    }
    if (trade !== saved.trade) await locked(userId, (tx) => saveTrade(tx, userId, { trade, revision: saved.revision }));
  });
  return getPaper(userId);
}

export const editPaperTrade = (userId: string, id: string, edit: PaperEditRequest) =>
  change(userId, id, true, (t, now) => editTrade(t, edit, now));
export const closePaperTrade = (userId: string, id: string, percent: number, actionId: string) =>
  change(userId, id, true, (t, now) => closeTrade(t, percent, now, actionId));
export const cancelPaperTrade = (userId: string, id: string) => change(userId, id, false, (t, now) => cancelTrade(t, now.at));

export async function closeAllPaper(userId: string, actionId: string): Promise<PaperResponse> {
  await retry(async () => {
    const active = await readActive(getDb(), userId);
    if (active.length === 0) return;
    const { followed, complete } = await follow(active, Date.now() - 1_000);
    if (!complete) throw noPrice();
    const symbols = [...new Set(followed.filter((f) => f.trade.status === "open").map((f) => f.trade.symbol))];
    const prices = new Map(await Promise.all(symbols.map(async (s) => [s, await priceNow(s)] as const)));
    await locked(userId, async (tx) => {
      for (const { trade, revision } of followed) {
        const done =
          trade.status === "open"
            ? closeTrade(trade, 100, prices.get(trade.symbol)!, actionId)
            : trade.status === "pending"
              ? cancelTrade(trade, Date.now())
              : trade;
        await saveTrade(tx, userId, { trade: done, revision });
      }
    });
  });
  return view(userId, true);
}

export async function resetPaper(userId: string): Promise<PaperResponse> {
  await locked(userId, (tx) => resetAccount(tx, userId));
  return view(userId, true);
}

/** Money a trade was holding back at a past moment. */
function heldAt(t: PaperTrade, at: number): bigint {
  if (Date.parse(t.createdAt) > at || (t.closedAt !== null && Date.parse(t.closedAt) <= at)) return ZERO;
  if (t.openedAt === null) return reserveFor(t.margin, t.leverage);
  if (Date.parse(t.openedAt) > at) return reserveFor(t.startMargin, t.leverage);
  const sold = t.fills.reduce((s, f) => (f.kind !== "entry" && Date.parse(f.at) <= at ? s + dec(f.qty) : s), ZERO);
  return (dec(t.startMargin) * (dec(t.qty) - sold)) / dec(t.qty);
}

/** True if the trade could have been paid for when it was opened, and the account still adds up now. */
function affordable(others: PaperTrade[], t: PaperTrade): boolean {
  const at = Date.parse(t.createdAt);
  const start = dec(START_BALANCE);
  const earned = others.flatMap((o) => o.fills).reduce((s, f) => (Date.parse(f.at) <= at ? s + dec(f.pnl) - dec(f.fee) : s), ZERO);
  const free = start + earned - others.reduce((s, o) => s + heldAt(o, at), ZERO);
  const now = [...others, t].reduce((s, o) => s + dec(o.realised) - heldAt(o, Date.now()), start);
  return heldAt(t, at) <= free && now >= ZERO;
}

/** A guest account, once. Only what they did and when is used: every price and result is worked out here. */
export async function importGuest(userId: string, guest: PaperGuestTrade[]): Promise<PaperImportResponse> {
  const nothing = async (): Promise<PaperImportResponse> => ({ ...(await getPaper(userId)), imported: 0, skipped: 0 });
  if ((await readAccount(getDb(), userId))?.guestImportedAt) return nothing();
  const until = Date.now() - SETTLE_MS;
  const recent = new Map<string, Promise<Candle[]>>();
  const queue = guest.filter((g, i) => g.at <= Date.now() && guest.findIndex((x) => x.id === g.id) === i);
  const replayed: PaperTrade[] = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const trade = await replayTrade(next, until, paperSource(next.order.symbol, recent));
      if (trade) replayed.push(trade);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  replayed.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  const imported = await locked(userId, async (tx) => {
    if ((await readAccount(tx, userId))?.guestImportedAt) return null;
    const all = (await readTrades(tx, userId)).map((s) => s.trade);
    const known = new Set(all.map((t) => t.id));
    let count = 0;
    for (const trade of replayed) {
      if (known.has(trade.id) || all.length >= MAX_TRADES) continue;
      if (isActive(trade) && all.filter(isActive).length >= MAX_ACTIVE) continue;
      if (!affordable(all, trade)) continue;
      await saveTrade(tx, userId, { trade, revision: 0 });
      all.push(trade);
      count++;
    }
    const first = all.reduce((t, x) => Math.min(t, Date.parse(x.createdAt)), Date.now());
    const values = { startedAt: new Date(first), guestImportedAt: new Date() };
    await tx.insert(paperAccounts).values({ userId, ...values }).onConflictDoUpdate({ target: paperAccounts.userId, set: values });
    return count;
  });
  if (imported === null) return nothing();
  return { ...(await getPaper(userId)), imported, skipped: guest.length - imported };
}

