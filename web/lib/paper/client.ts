import type {
  PaperEditRequest,
  PaperGuestAction,
  PaperGuestTrade,
  PaperHistoryResponse,
  PaperImportResponse,
  PaperOrderInput,
  PaperResponse,
  PaperTrade,
} from "@/lib/contracts";
import { BINANCE_REST, binanceCandles } from "@/lib/live-prices/feeds";
import { accountOf, checkBalance, endedAt } from "./account";
import { createCandles } from "./candles";
import { cancelTrade, closeTrade, editTrade, followTrade, isActive, PaperProblem, placeTrade, type Now } from "./engine";
import { MAX_ACTIONS, MAX_ACTIVE, MAX_IMPORT, SETTLE_MS } from "./rules";

/** What the screen needs, whether the account lives on this device or on the server. */
export interface PaperClient {
  guest: boolean;
  read(): Promise<PaperResponse>;
  open(id: string, order: PaperOrderInput): Promise<PaperResponse>;
  edit(id: string, edit: PaperEditRequest): Promise<PaperResponse>;
  close(id: string, percent: number, actionId: string): Promise<PaperResponse>;
  cancel(id: string): Promise<PaperResponse>;
  closeAll(actionId: string): Promise<PaperResponse>;
  reset(): Promise<PaperResponse>;
  /** Finished trades, newest first. */
  past(cursor: string | null): Promise<PaperHistoryResponse>;
}

/** `problem` has a sentence in lib/paper/words.ts. */
export class PaperFailure extends Error {
  constructor(readonly problem: string) {
    super(problem);
  }
}

/* ---------- Signed in: the server decides everything ---------- */

async function call<T = PaperResponse>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/paper${path}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new PaperFailure("offline");
  }
  if (response.ok) return response.json();
  const answer = await response.json().catch(() => null);
  throw new PaperFailure(answer?.problem ?? answer?.error?.code ?? "SERVER_ERROR");
}

export const serverClient: PaperClient = {
  guest: false,
  read: () => call("GET", ""),
  open: (id, order) => call("PUT", `/trades/${id}`, order),
  edit: (id, edit) => call("PATCH", `/trades/${id}`, edit),
  close: (id, percent, actionId) => call("POST", `/trades/${id}/close`, { percent, actionId }),
  cancel: (id) => call("DELETE", `/trades/${id}`),
  closeAll: (actionId) => call("POST", "/close-all", { actionId }),
  reset: () => call("POST", "/reset", { confirm: true }),
  past: (cursor) => call<PaperHistoryResponse>("GET", `/history${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`),
};

/* ---------- Guest: the same engine, saved on this device ---------- */

const KEY = "cp.paper";
/** Keeps the saved text small enough for every browser. A reset, or signing in, makes room again. */
const MAX_GUEST_TRADES = 200;
/** The server reads at most 32 KB. */
const MAX_BODY = 30_000;

interface Saved {
  startedAt: string;
  trades: PaperTrade[];
  /** What was done and when, so a signed-in account can live the same trades again. */
  log: PaperGuestTrade[];
}

const fresh = (): Saved => ({ startedAt: new Date().toISOString(), trades: [], log: [] });
/** Used when the browser blocks storage. Lasts until the page closes. */
let memory: Saved | null = null;

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Saved;
      if (Array.isArray(saved.trades) && Array.isArray(saved.log)) return saved;
    }
    return memory ?? fresh();
  } catch {
    return memory ?? fresh();
  }
}

function save(next: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    memory = null;
  } catch {
    memory = next;
  }
}

let queue: Promise<unknown> = Promise.resolve();
/** One change at a time, across every tab of this browser. */
function alone<T>(run: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request(KEY, run) as Promise<T>;
  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
}

/** How far this device's clock is off. A phone that is five minutes ahead would otherwise miss five minutes of stops. */
let offset: number | null = null;
const clock = () => Date.now() + (offset ?? 0);

async function setClock() {
  if (offset !== null) return;
  const from = Date.now();
  const response = await fetch(`${BINANCE_REST}/api/v3/time`, QUIET());
  const { serverTime } = (await response.json()) as { serverTime: number };
  const to = Date.now();
  if (!(serverTime > 0)) throw new Error("No exchange time");
  const found = serverTime - (from + to) / 2;
  offset = Math.abs(found) > 1_000 ? found : 0;
}

/** Nothing about the visitor goes along. */
const QUIET = (): RequestInit => ({ cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(5_000) });

const candles = createCandles(async (symbol, interval, from, to, limit = 1000) =>
  binanceCandles(symbol, interval, { startTime: from, endTime: to === undefined ? undefined : to - 1, limit }),
  clock,
);
/** For tests. */
export function forget() {
  candles.clear();
  offset = null;
  memory = null;
}

/** Always the main exchange, also while the chart shows the backup. A fill never uses a price from somewhere else. */
async function priceNow(symbol: string): Promise<Now> {
  try {
    await setClock();
    const response = await fetch(`${BINANCE_REST}/api/v3/ticker/price?symbol=${symbol}`, QUIET());
    const { price } = (await response.json()) as { price: string };
    if (!response.ok || !(Number(price) > 0)) throw new Error();
    return { market: price.includes(".") ? price.replace(/\.?0+$/, "") : price, at: clock() };
  } catch {
    throw new PaperFailure("MARKET_DATA_UNAVAILABLE");
  }
}

/** Follows running trades to `ago` milliseconds before now. */
async function follow(trades: PaperTrade[], ago = SETTLE_MS) {
  if (!trades.some(isActive)) return { trades, upToDate: true };
  try {
    await setClock();
  } catch {
    return { trades, upToDate: false };
  }
  const to = clock() - ago;
  let upToDate = true;
  const recent = new Map();
  const next = await Promise.all(
    trades.map(async (t) => {
      if (!isActive(t)) return t;
      try {
        return await followTrade(t, to, candles.source(t.symbol, recent));
      } catch {
        upToDate = false;
        return t;
      }
    }),
  );
  return { trades: next, upToDate };
}

const view = (saved: Saved, upToDate: boolean): PaperResponse => ({
  account: accountOf(saved.trades, saved.startedAt),
  upToDate,
  now: clock(),
  guestImported: false,
  inJournal: [],
});

const plainProblem = (error: unknown) => (error instanceof PaperProblem ? new PaperFailure(error.problem) : error);

/** Brings one trade up to date and changes it. If the change comes too late, what happened first is still saved. */
const change = (id: string, needsPrice: boolean, apply: (t: PaperTrade, now: Now) => PaperTrade, action: (at: number) => PaperGuestAction) =>
  alone(async () => {
    const saved = load();
    const { trades, upToDate } = await follow(saved.trades, 1_000);
    if (!upToDate) throw new PaperFailure("MARKET_DATA_UNAVAILABLE");
    const trade = trades.find((t) => t.id === id);
    if (!trade) throw new PaperFailure("NOT_FOUND");
    const now = needsPrice && isActive(trade) ? await priceNow(trade.symbol) : { market: "0", at: clock() };
    try {
      const changed = apply(trade, now);
      const next: Saved = {
        ...saved,
        trades: trades.map((t) => (t.id === id ? changed : t)),
        log: changed === trade ? saved.log : saved.log.map((l) => (l.id === id ? { ...l, actions: [...l.actions, action(now.at)] } : l)),
      };
      save(next);
      return view(next, true);
    } catch (error) {
      save({ ...saved, trades });
      throw plainProblem(error);
    }
  });

export const guestClient: PaperClient = {
  guest: true,
  read: () =>
    alone(async () => {
      const saved = load();
      const { trades, upToDate } = await follow(saved.trades);
      const next = { ...saved, trades };
      if (trades.some((t, i) => t !== saved.trades[i])) save(next);
      return view(next, upToDate);
    }),
  open: (id, order) =>
    alone(async () => {
      const saved = load();
      if (saved.trades.some((t) => t.id === id)) return view(saved, true);
      const { trades, upToDate } = await follow(saved.trades);
      if (!upToDate) throw new PaperFailure("MARKET_DATA_UNAVAILABLE");
      if (trades.filter(isActive).length >= MAX_ACTIVE) throw new PaperFailure("LIMIT_REACHED");
      if (trades.length >= MAX_GUEST_TRADES) throw new PaperFailure("guest-full");
      const now = await priceNow(order.symbol);
      try {
        const trade = placeTrade(id, order, now);
        checkBalance(trades, order.margin, order.leverage);
        const next: Saved = {
          startedAt: saved.trades.length === 0 ? trade.createdAt : saved.startedAt,
          trades: [...trades, trade],
          log: [...saved.log, { id, order, at: now.at, actions: [] }],
        };
        save(next);
        return view(next, true);
      } catch (error) {
        save({ ...saved, trades });
        throw plainProblem(error);
      }
    }),
  edit: (id, edit) => change(id, true, (t, now) => editTrade(t, edit, now), (at) => ({ kind: "edit", at, ...edit })),
  close: (id, percent, actionId) =>
    change(id, true, (t, now) => closeTrade(t, percent, now, actionId), (at) => ({ kind: "close", at, actionId, percent })),
  cancel: (id) => change(id, false, (t, now) => cancelTrade(t, now.at), (at) => ({ kind: "cancel", at })),
  closeAll: (actionId) =>
    alone(async () => {
      const saved = load();
      const { trades, upToDate } = await follow(saved.trades, 1_000);
      if (!upToDate) throw new PaperFailure("MARKET_DATA_UNAVAILABLE");
      const symbols = [...new Set(trades.filter((t) => t.status === "open").map((t) => t.symbol))];
      const prices = new Map(await Promise.all(symbols.map(async (s) => [s, await priceNow(s)] as const)));
      const actions = new Map<string, PaperGuestAction>();
      const done = trades.map((t) => {
        if (t.status === "open") {
          const now = prices.get(t.symbol)!;
          actions.set(t.id, { kind: "close", at: now.at, actionId, percent: 100 });
          return closeTrade(t, 100, now, actionId);
        }
        if (t.status !== "pending") return t;
        const at = clock();
        actions.set(t.id, { kind: "cancel", at });
        return cancelTrade(t, at);
      });
      const next = { ...saved, trades: done, log: saved.log.map((l) => (actions.has(l.id) ? { ...l, actions: [...l.actions, actions.get(l.id)!] } : l)) };
      save(next);
      return view(next, true);
    }),
  reset: () =>
    alone(async () => {
      const next = fresh();
      save(next);
      return view(next, true);
    }),
  past: async () => ({ trades: load().trades.filter((t) => !isActive(t)).sort((a, b) => endedAt(b) - endedAt(a)), nextCursor: null }),
};

/** How many guest trades wait on this device. */
export const guestCount = () => load().trades.length;

/** The newest trades that fit in one request, oldest first. Running ones come before finished ones. */
export function guestTrades({ trades, log }: Pick<Saved, "trades" | "log"> = load()): PaperGuestTrade[] {
  const active = new Set(trades.filter(isActive).map((t) => t.id));
  const newest = [...log].reverse().sort((a, b) => Number(active.has(b.id)) - Number(active.has(a.id)));
  const out: PaperGuestTrade[] = [];
  let size = 20;
  for (const entry of newest) {
    if (entry.actions.length > MAX_ACTIONS) continue;
    size += new TextEncoder().encode(JSON.stringify(entry)).length + 1;
    if (out.length === MAX_IMPORT || size > MAX_BODY) break;
    out.push(entry);
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Brings the guest account over. The copy here is removed only after the server has saved it. */
export async function importGuestAccount(): Promise<PaperImportResponse> {
  const answer = await call<PaperImportResponse>("POST", "/import", { trades: guestTrades() });
  await alone(async () => save(fresh()));
  return answer;
}

/** Another tab changed the guest account. */
export function onGuestChange(fn: () => void): () => void {
  const listen = (e: StorageEvent) => {
    if (e.key === KEY) fn();
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
}
