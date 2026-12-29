"use client";

import { useSyncExternalStore } from "react";
import type { JournalTradeInput, Locale, PaperFill, PaperImportResponse, PaperResponse, PaperTrade } from "@/lib/contracts";
import { followPrice, lastPrice } from "@/lib/live-prices";
import { getSession } from "@/lib/ui/api";
import { accountStore } from "@/lib/ui/store";
import { guestClient, guestCount, importGuestAccount, onGuestChange, PaperFailure, serverClient, type PaperClient } from "./client";
import { touches } from "./engine";
import { SETTLE_MS } from "./rules";

/*
 * The one place that holds the paper account on this page. It
 * - picks the guest or the server account,
 * - looks again when a live price touches a level, when the tab comes back, and once a minute,
 * - turns new fills into moments to show.
 *
 * A live price never fills anything by itself. It only asks the engine to look at the finished candles.
 */

export interface Moment {
  key: string;
  trade: PaperTrade;
  fill: PaperFill;
}

export interface PaperState {
  status: "loading" | "ready" | "failed";
  guest: boolean;
  data: PaperResponse | null;
  /** The last refusal, as a key for lib/paper/words.ts. */
  problem: string | null;
  /** What is being sent right now, so its button can wait. */
  busy: string | null;
  /** Things that just happened, oldest first. */
  moments: Moment[];
  /** Things that happened since the last visit. */
  away: Moment[];
  /** Trades whose level was just touched and is being checked. */
  checking: string[];
  /** Guest trades on this device that a signed-in account could take over. */
  offer: number;
  brought: Pick<PaperImportResponse, "imported" | "skipped"> | null;
}

const SEEN = "cp.paper.seen";
const FIRST: PaperState = { status: "loading", guest: true, data: null, problem: null, busy: null, moments: [], away: [], checking: [], offer: 0, brought: null };

let state = FIRST;
let client: PaperClient | null = null;
const watchers = new Set<() => void>();
const set = (next: Partial<PaperState>) => {
  state = { ...state, ...next };
  watchers.forEach((fn) => fn());
};
export const usePaper = () =>
  useSyncExternalStore(
    (fn) => {
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    () => state,
    () => FIRST,
  );

const remember = {
  get: (): number => {
    try {
      return Number(localStorage.getItem(SEEN)) || 0;
    } catch {
      return 0;
    }
  },
  set: (at: number) => {
    try {
      localStorage.setItem(SEEN, String(at));
    } catch {
      // Then nothing is said about the time away.
    }
  },
};

/* ---------- New data ---------- */

const keyOf = (t: PaperTrade, f: PaperFill) => `${t.id}:${f.number}`;
export const fillsOf = ({ account }: PaperResponse): Moment[] =>
  [...account.active, ...account.recent]
    .flatMap((trade) => trade.fills.map((fill) => ({ key: keyOf(trade, fill), trade, fill })))
    .sort((a, b) => Date.parse(a.fill.at) - Date.parse(b.fill.at));

let known: Set<string> | null = null;
/** Newer answers win when two arrive out of order. */
let latest = 0;

function take(data: PaperResponse) {
  if (data.now < latest) return;
  latest = data.now;
  const all = fillsOf(data);
  let { moments, away } = state;
  if (known === null) {
    const seen = remember.get();
    // Only what the market did. A person knows what they tapped themselves.
    away = seen ? all.filter((m) => Date.parse(m.fill.at) > seen && m.fill.seenOn !== "live") : [];
  } else {
    const before = known;
    moments = [...moments, ...all.filter((m) => !before.has(m.key))].slice(-6);
  }
  known = new Set(all.map((m) => m.key));
  remember.set(data.now);
  set({ data, moments, away, status: "ready" });
  followLevels();
}

const reason = (error: unknown) => (error instanceof PaperFailure ? error.problem : "SERVER_ERROR");

let reading: Promise<void> | null = null;
/** Looks at the market again. Calls at the same time share one answer. */
export function refresh(): Promise<void> {
  if (!client) return Promise.resolve();
  if (reading) return reading;
  const from = client;
  const run: Promise<void> = from
    .read()
    .then((data) => {
      if (from === client) take(data);
    })
    .catch((error: unknown) => {
      if (reason(error) === "UNAUTHENTICATED") return choose();
      set(state.data ? { data: { ...state.data, upToDate: false } } : { status: "failed", problem: reason(error) });
    })
    .finally(() => {
      if (reading === run) reading = null;
    });
  reading = run;
  return run;
}

/** Sends one change. Returns true when it worked. */
export async function act(name: string, run: (c: PaperClient) => Promise<PaperResponse>): Promise<boolean> {
  if (!client || state.busy) return false;
  set({ busy: name, problem: null });
  try {
    take(await run(client));
    set({ busy: null });
    return true;
  } catch (error) {
    set({ busy: null, problem: reason(error) });
    // The refusal may mean that something happened meanwhile, such as a stop.
    void refresh();
    return false;
  }
}

export const dismissMoment = (key: string) => set({ moments: state.moments.filter((m) => m.key !== key) });
export const dismissAway = () => set({ away: [] });
export const dismissProblem = () => set({ problem: null });
export const dismissBrought = () => set({ brought: null });

/** A reset starts from nothing, so old fills must not count as new. */
export async function reset() {
  const ok = await act("reset", (c) => c.reset());
  if (ok) set({ moments: [], away: [] });
  return ok;
}

/** One page of finished trades. */
export const pastTrades = (cursor: string | null) => (client ?? guestClient).past(cursor);

/* ---------- Levels ---------- */

let following = new Map<string, () => void>();
const tries = new Map<string, number>();
let look: ReturnType<typeof setTimeout> | undefined;

/** Follows the price of every coin with a running trade, also the ones that are not on the screen. */
function followLevels() {
  const symbols = new Set(state.data?.account.active.map((t) => t.symbol));
  const next = new Map<string, () => void>();
  for (const symbol of symbols) next.set(symbol, following.get(symbol) ?? followPrice(symbol, () => check(symbol), true));
  for (const [symbol, stop] of following) if (!next.has(symbol)) stop();
  following = next;
  const ids = new Set(state.data?.account.active.map((t) => t.id));
  for (const id of tries.keys()) if (!ids.has(id)) tries.delete(id);
}

function check(symbol: string) {
  const live = lastPrice(symbol);
  // Fills come from the main exchange, so another exchange's price proves nothing.
  if (!live || live.feed !== "binance" || !state.data) return;
  const c = { openTime: live.at, open: live.price, high: live.price, low: live.price, close: live.price, volume: 0 };
  for (const t of state.data.account.active) {
    if (t.symbol !== symbol || live.at < t.checkedUntil || !touches(t, c) || state.checking.includes(t.id)) continue;
    const count = tries.get(t.id) ?? 0;
    if (count > 4) continue;
    tries.set(t.id, count + 1);
    set({ checking: [...state.checking, t.id] });
    clearTimeout(look);
    // The second has to be over before its candle is final.
    look = setTimeout(() => void refresh().finally(() => set({ checking: [] })), SETTLE_MS + 1_300 + count * 2_000);
  }
}

/* ---------- Start and stop ---------- */

async function choose() {
  let signedIn: boolean;
  try {
    ({ signedIn } = await getSession());
  } catch {
    // Not knowing is not the same as being signed out: an account must not seem empty.
    if (accountStore.get().signedIn) return set({ status: "failed", problem: "offline" });
    signedIn = false;
  }
  const next = signedIn ? serverClient : guestClient;
  if (client !== next) {
    client = next;
    known = null;
    latest = 0;
    set({ ...FIRST, guest: next.guest });
  }
  reading = null;
  await refresh();
  if (signedIn) set({ offer: state.data && !state.data.guestImported ? guestCount() : 0 });
}

export const retry = () => {
  set({ status: "loading", problem: null });
  return choose();
};

let users = 0;
let stopAll = () => {};
/** Call the result to stop. */
export function start(): () => void {
  if (++users === 1) {
    void choose();
    const visible = () => !document.hidden && void refresh();
    const timer = setInterval(visible, 60_000);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", visible);
    const left = () => void choose();
    window.addEventListener("cp:signed-out", left);
    const offGuest = onGuestChange(() => client?.guest && void refresh());
    stopAll = () => {
      clearInterval(timer);
      clearTimeout(look);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", visible);
      window.removeEventListener("cp:signed-out", left);
      offGuest();
      following.forEach((stop) => stop());
      following = new Map();
      client = null;
      known = null;
      latest = 0;
      state = FIRST;
    };
  }
  return () => {
    if (--users === 0) stopAll();
  };
}

export async function bringGuest() {
  set({ busy: "import", problem: null });
  try {
    const answer = await importGuestAccount();
    // Old trades are not news.
    known = null;
    remember.set(answer.now);
    take(answer);
    set({ busy: null, offer: 0, brought: { imported: answer.imported, skipped: answer.skipped } });
  } catch (error) {
    set({ busy: null, problem: reason(error) });
  }
}
export const declineGuest = () => set({ offer: 0 });

/* ---------- Journal ---------- */

/** Average price of every part that was closed. */
export function exitPrice(t: PaperTrade): number {
  const out = t.fills.filter((f) => f.kind !== "entry");
  const qty = out.reduce((s, f) => s + Number(f.qty), 0);
  return out.reduce((s, f) => s + Number(f.price) * Number(f.qty), 0) / qty;
}

export function journalEntry(t: PaperTrade, locale: Locale): JournalTradeInput {
  const size = (Number(t.qty) * Number(t.entry)).toFixed(2);
  const result = `${Number(t.realised) >= 0 ? "+" : ""}${Number(t.realised).toFixed(2)}`;
  return {
    market: t.symbol.replace(/USDT$/, "/USDT"),
    direction: t.side,
    openedAt: t.openedAt!,
    closedAt: t.closedAt,
    entry: t.entry!,
    exit: String(Number(exitPrice(t).toFixed(8))),
    stop: t.firstStop,
    // The journal counts in rupees and this trade never had any, so the size goes into the note.
    amount: null,
    fees: null,
    setup: t.setup,
    mistakes: [],
    note:
      locale === "en"
        ? `Paper trade with virtual money. Size ${size} USDT at ${t.leverage}x. Result ${result} USDT after fees.`
        : `Virtual paise wala paper trade. Size ${size} USDT, ${t.leverage}x par. Fees ke baad result ${result} USDT.`,
    signalId: t.signalId,
    paper: true,
  };
}

export async function toJournal(t: PaperTrade, locale: Locale) {
  if (state.busy || state.data?.inJournal.includes(t.id)) return;
  set({ busy: `journal:${t.id}`, problem: null });
  try {
    const response = await fetch(`/api/journal/${t.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(journalEntry(t, locale)),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      const code = (await response.json().catch(() => null))?.error?.code;
      throw new PaperFailure(code === "LIMIT_REACHED" ? "journal-full" : (code ?? "SERVER_ERROR"));
    }
    set({ busy: null, data: state.data && { ...state.data, inJournal: [...state.data.inJournal, t.id] } });
  } catch (error) {
    set({ busy: null, problem: error instanceof PaperFailure ? error.problem : "offline" });
  }
}
