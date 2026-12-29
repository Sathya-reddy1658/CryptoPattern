import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as deleteAccount } from "@/app/api/account/delete/route";
import { GET as exportRoute } from "@/app/api/account/export/route";
import { PUT as putJournal } from "@/app/api/journal/[id]/route";
import { POST as closeAllRoute } from "@/app/api/paper/close-all/route";
import { GET as historyRoute } from "@/app/api/paper/history/route";
import { POST as importRoute } from "@/app/api/paper/import/route";
import { POST as resetRoute } from "@/app/api/paper/reset/route";
import { GET as readRoute } from "@/app/api/paper/route";
import { POST as closeRoute } from "@/app/api/paper/trades/[id]/close/route";
import { DELETE as cancelRoute, PATCH as editRoute, PUT as openRoute } from "@/app/api/paper/trades/[id]/route";
import { getDb } from "@/db/client";
import { journalTrades, paperAccounts, paperFills, paperTrades, rateLimits } from "@/db/schema";
import type {
  PaperEditRequest,
  PaperGuestTrade,
  PaperHistoryResponse,
  PaperImportResponse,
  PaperOrderInput,
  PaperResponse,
  PaperTrade,
} from "@/lib/contracts";
import { dec } from "@/lib/paper/decimal";
import { setFlag } from "@/server/flags";
import { clearCandleBlocks } from "@/server/paper/candles";
import { FakeMarket } from "./market";
import { captureEmails, createTestDatabase, get, post, signIn, SITE } from "./setup";

createTestDatabase();
const [SECOND, MINUTE, HOUR] = [1000, 60_000, 3_600_000];
const START = Math.floor(Date.now() / HOUR) * HOUR + 10 * SECOND;
const market = new FakeMarket();
let ann: string;
let bob: string;

beforeAll(async () => {
  const emails = captureEmails();
  ann = await signIn(emails, "ann@example.com");
  bob = await signIn(emails, "bob@example.com");
});
beforeEach(async () => {
  vi.restoreAllMocks();
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  clearCandleBlocks();
  market.down = false;
  market.outages = [];
  market.calls = 0;
  market.prices = { BTCUSDT: [[0, 100]], ETHUSDT: [[0, 10]] };
  market.install();
  for (const table of [paperTrades, paperAccounts, journalTrades, rateLimits]) await getDb().delete(table);
});
afterEach(() => vi.useRealTimers());

const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
/** The price changes to this, `after` milliseconds from now. */
const move = (price: number, after = 0, symbol = "BTCUSDT") => market.prices[symbol].push([Date.now() + after, price]);

const order = (o: Partial<PaperOrderInput> = {}): PaperOrderInput => ({
  symbol: "BTCUSDT", side: "long", type: "market", price: null, margin: "1000", leverage: 1,
  stop: null, targets: [], trail: false, signalId: null, setup: null, ...o,
});
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (method: string, body: unknown, cookie: string, origin = SITE) =>
  new Request(`${SITE}/api/paper`, { method, headers: { "content-type": "application/json", origin, cookie }, body: body === undefined ? undefined : JSON.stringify(body) });

const open = (o: Partial<PaperOrderInput> = {}, { id = randomUUID() as string, cookie = ann } = {}) => openRoute(send("PUT", order(o), cookie), ctx(id));
const edit = (id: string, body: PaperEditRequest, cookie = ann) => editRoute(send("PATCH", body, cookie), ctx(id));
const close = (id: string, percent = 100, { cookie = ann, actionId = randomUUID() as string } = {}) =>
  closeRoute(send("POST", { percent, actionId }, cookie), ctx(id));
const cancel = (id: string, cookie = ann) => cancelRoute(send("DELETE", undefined, cookie), ctx(id));
const read = async (cookie = ann) => (await (await readRoute(get("/api/paper", cookie))).json()) as PaperResponse;
const ok = async (r: Response | Promise<Response>) => {
  const response = await r;
  const body = await response.json();
  expect(response.status, JSON.stringify(body)).toBe(200);
  return body as PaperResponse;
};
const find = (r: PaperResponse, id: string) => [...r.account.active, ...r.account.recent].find((t) => t.id === id) as PaperTrade;
const kinds = (t: PaperTrade) => t.fills.map((f) => (f.target ? `tp${f.target}` : f.kind));

describe("opening a trade", () => {
  it("fills at the server's price and saves it", async () => {
    const id = randomUUID();
    const r = await ok(open({ leverage: 10, stop: "95", targets: [{ price: "110", share: 100 }] }, { id }));
    expect(find(r, id)).toMatchObject({ status: "open", entry: "100.02", liquidation: "90.5181" });
    expect(await read()).toMatchObject({ upToDate: true, account: { active: [find(r, id)] } });
    expect(Number(r.account.balance)).toBeLessThan(10000);
  });
  it("ignores any price, profit or balance the browser adds", async () => {
    const id = randomUUID();
    const body = { ...order(), entry: "1", realised: "999999", balance: "1000000", fills: [{ pnl: "5000" }], status: "closed" };
    const r = await ok(openRoute(send("PUT", body, ann), ctx(id)));
    expect(find(r, id)).toMatchObject({ entry: "100.02", status: "open" });
    expect(Number(r.account.balance)).toBeLessThan(10000);
  });
  it("opens one trade for a double tap, even ten at the same moment", async () => {
    const id = randomUUID();
    const all = await Promise.all(Array.from({ length: 10 }, () => open({}, { id })));
    expect(all.map((r) => r.status)).toEqual(Array(10).fill(200));
    expect(await getDb().$count(paperTrades)).toBe(1);
    expect(await getDb().$count(paperFills)).toBe(1);
  });
  it("cannot spend the same money twice in two tabs", async () => {
    const all = await Promise.all(Array.from({ length: 6 }, () => open({ margin: "6000" })));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await all.find((r) => r.status === 409)!.json()).toMatchObject({ problem: "balance" });
    expect(await getDb().$count(paperTrades)).toBe(1);
  });
  it("answers with a reason the page can translate", async () => {
    const wrong = await open({ stop: "105" });
    expect(wrong.status).toBe(400);
    expect(await wrong.json()).toMatchObject({ error: { code: "BAD_REQUEST" }, problem: "stop-side" });
  });
  it("refuses bad input", async () => {
    for (const bad of [
      { symbol: "FAKEUSDT" }, { margin: "-5" }, { margin: "1e9" }, { margin: "0" }, { margin: "NaN" }, { leverage: 100 }, { leverage: 0 },
      { type: "limit" as const, price: "abc" }, { stop: "0" }, { side: "up" as never },
      { targets: Array(4).fill({ price: "110", share: 25 }) }, { signalId: "x" }, { setup: "x".repeat(61) },
    ])
      expect((await open(bad)).status, JSON.stringify(bad)).toBe(400);
    expect((await openRoute(send("PUT", order(), ann), ctx("not-an-id"))).status).toBe(400);
    expect(await getDb().$count(paperTrades)).toBe(0);
  });
  it("opens nothing without a live price", async () => {
    market.down = true;
    const r = await open();
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({ error: { code: "MARKET_DATA_UNAVAILABLE" } });
    expect(await getDb().$count(paperTrades)).toBe(0);
  });
  it("stops at 30 open trades", async () => {
    for (let i = 0; i < 30; i++) expect((await open({ type: "limit", price: "50", margin: "10" })).status).toBe(200);
    expect(await (await open({ margin: "10" })).json()).toMatchObject({ error: { code: "LIMIT_REACHED" } });
  });
});

describe("while the site is closed", () => {
  it("finds fill, targets and stop in order after four days", async () => {
    const id = randomUUID();
    await ok(open({ type: "limit", price: "95", stop: "90", targets: [{ price: "105", share: 50 }, { price: "120", share: 50 }], trail: true }, { id }));
    move(94, 5 * HOUR);
    move(106, 30 * HOUR + 7 * SECOND);
    move(93, 70 * HOUR);
    later(96 * HOUR);
    const t = find(await read(), id);
    expect(kinds(t)).toEqual(["entry", "tp1", "stop"]);
    expect(t.fills.map((f) => Date.parse(f.at) - START)).toEqual([5 * HOUR, 30 * HOUR + 7 * SECOND, 70 * HOUR]);
    expect(t).toMatchObject({ status: "closed", stop: "95" });
  });
  it("gives the same answer when two devices look at the same moment", async () => {
    const id = randomUUID();
    await ok(open({ stop: "90", leverage: 5 }, { id }));
    move(89, HOUR);
    later(3 * HOUR);
    const both = await Promise.all([read(), read(), read()]);
    for (const r of both) expect(kinds(find(r, id))).toEqual(["entry", "stop"]);
    expect(await getDb().$count(paperFills)).toBe(2);
  });
  it("liquidates and never loses more than the money set aside", async () => {
    const id = randomUUID();
    await ok(open({ leverage: 20, margin: "500" }, { id }));
    move(50, HOUR);
    later(2 * HOUR);
    const r = await read();
    expect(kinds(find(r, id))).toEqual(["entry", "liquidation"]);
    expect(Number(r.account.balance)).toBeGreaterThan(10000 - 500 - 5.01);
    expect(r.account.stats.liquidations).toBe(1);
  });
  it("says so when the exchange does not answer, and catches up later", async () => {
    const id = randomUUID();
    await ok(open({ stop: "95" }, { id }));
    move(90, HOUR);
    later(2 * HOUR);
    market.down = true;
    const r = await read();
    expect(r.upToDate).toBe(false);
    expect(find(r, id).status).toBe("open");
    market.down = false;
    expect(find(await read(), id).status).toBe("closed");
  });
  it("asks the exchange once for many trades on one coin", async () => {
    for (let i = 0; i < 12; i++) await ok(open({ margin: "100", stop: "90" }));
    later(10 * HOUR);
    market.calls = 0;
    await read();
    expect(market.calls).toBeLessThan(12);
  });
});

describe("managing", () => {
  it("closes half, then the rest", async () => {
    const id = randomUUID();
    await ok(open({ leverage: 2 }, { id }));
    move(110, MINUTE);
    later(2 * MINUTE);
    const half = find(await ok(close(id, 50)), id);
    expect(half.status).toBe("open");
    const r = await ok(close(id));
    expect(find(r, id)).toMatchObject({ status: "closed", margin: "0", remaining: "0" });
    expect(dec(r.account.balance)).toBe(dec("10000") + dec(find(r, id).realised));
    expect(r.account.available).toBe(r.account.balance);
  });
  it("a repeated tap on close counts once", async () => {
    const id = randomUUID();
    await ok(open({}, { id }));
    later(MINUTE);
    const actionId = randomUUID();
    await Promise.all(Array.from({ length: 5 }, () => close(id, 50, { actionId })));
    expect(kinds(find(await read(), id))).toEqual(["entry", "manual"]);
  });
  it("two tabs: one moves the stop while the other closes half, and both count", async () => {
    const id = randomUUID();
    await ok(open({ stop: "90" }, { id }));
    later(MINUTE);
    const [a, b] = await Promise.all([edit(id, { stop: "95" }), close(id, 50)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const t = find(await read(), id);
    expect(t.stop).toBe("95");
    expect(kinds(t)).toEqual(["entry", "manual"]);
  });
  it("a stop that was hit first beats a late close, and is kept", async () => {
    const id = randomUUID();
    await ok(open({ stop: "95" }, { id }));
    move(94, MINUTE);
    move(120, 2 * MINUTE);
    later(5 * MINUTE);
    const r = await close(id);
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ problem: "not-open" });
    expect(kinds(find(await read(), id))).toEqual(["entry", "stop"]);
  });
  it("moves and cancels a waiting order", async () => {
    const id = randomUUID();
    await ok(open({ type: "limit", price: "90" }, { id }));
    expect(find(await ok(edit(id, { price: "92" })), id).price).toBe("92");
    expect(find(await ok(cancel(id)), id).status).toBe("cancelled");
    expect((await cancel(id)).status).toBe(200);
    expect((await close(id)).status).toBe(409);
    expect((await read()).account).toMatchObject({ balance: "10000", available: "10000" });
  });
  it("closes everything at once, twice without harm", async () => {
    await ok(open());
    await ok(open({ symbol: "ETHUSDT", side: "short" }));
    await ok(open({ type: "stop", price: "120" }));
    later(MINUTE);
    const body = { actionId: randomUUID() };
    const r = await ok(closeAllRoute(send("POST", body, ann)));
    expect(r.account.active).toEqual([]);
    expect(r.account.recent.map((t) => t.status).sort()).toEqual(["cancelled", "closed", "closed"]);
    expect(await ok(closeAllRoute(send("POST", body, ann)))).toMatchObject({ account: { balance: r.account.balance } });
  });
  it("starts again after a reset", async () => {
    await ok(open());
    expect((await resetRoute(send("POST", {}, ann))).status).toBe(400);
    const r = await ok(resetRoute(send("POST", { confirm: true }, ann)));
    expect(r.account).toMatchObject({ balance: "10000", active: [], recent: [] });
    expect(await getDb().$count(paperFills)).toBe(0);
  });
  it("pages through the history", async () => {
    for (let i = 0; i < 53; i++) {
      const id = randomUUID();
      if (i % 25 === 0) await getDb().delete(rateLimits);
      await open({ type: "limit", price: "50", margin: "10" }, { id });
      later(SECOND);
      await cancel(id);
    }
    const first = (await (await historyRoute(get("/api/paper/history", ann))).json()) as PaperHistoryResponse;
    expect(first.trades).toHaveLength(50);
    const second = (await (await historyRoute(get(`/api/paper/history?cursor=${first.nextCursor}`, ann))).json()) as PaperHistoryResponse;
    expect(second.trades).toHaveLength(3);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.trades, ...second.trades].map((t) => t.id)).size).toBe(53);
  });
});

describe("who may do what", () => {
  it("needs a sign-in everywhere", async () => {
    const id = randomUUID();
    const answers = await Promise.all([
      readRoute(get("/")), open({}, { cookie: "" }), edit(id, { stop: null }, ""), close(id, 100, { cookie: "" }), cancel(id, ""),
      closeAllRoute(send("POST", { actionId: id }, "")), resetRoute(send("POST", { confirm: true }, "")),
      importRoute(send("POST", { trades: [] }, "")), historyRoute(get("/")),
    ]);
    expect(answers.map((r) => r.status)).toEqual(Array(9).fill(401));
  });
  it("nobody can see, change, close or cancel someone else's trade", async () => {
    const [running, waiting] = [randomUUID(), randomUUID()];
    await ok(open({ stop: "90" }, { id: running }));
    await ok(open({ type: "limit", price: "90" }, { id: waiting }));
    const before = await getDb().select().from(paperTrades).orderBy(paperTrades.id);
    for (const r of [await edit(running, { stop: "95" }, bob), await close(running, 100, { cookie: bob }), await cancel(waiting, bob)])
      expect(r.status).toBe(404);
    expect((await read(bob)).account).toMatchObject({ active: [], recent: [], balance: "10000" });
    await closeAllRoute(send("POST", { actionId: randomUUID() }, bob));
    await resetRoute(send("POST", { confirm: true }, bob));
    // The same id belongs to each person separately: Bob gets his own trade, Ann's stays as it is.
    await ok(open({ side: "short" }, { id: running, cookie: bob }));
    expect(await getDb().select().from(paperTrades).where(eq(paperTrades.userId, before[0].userId)).orderBy(paperTrades.id)).toEqual(before);
  });
  it("refuses other websites, and too many requests", async () => {
    expect((await openRoute(send("PUT", order(), ann, "https://evil.example"), ctx(randomUUID()))).status).toBe(403);
    let last = 200;
    for (let i = 0; i < 61; i++) last = (await cancel(randomUUID())).status;
    expect(last).toBe(429);
    expect((await cancel(randomUUID(), bob)).status).toBe(404);
  });
});

describe("bringing a guest account over", () => {
  const guest = (o: Partial<PaperOrderInput>, ago: number, actions: PaperGuestTrade["actions"] = []): PaperGuestTrade => ({ id: randomUUID(), order: order(o), at: Date.now() - ago, actions });
  const bring = async (trades: unknown[], cookie = ann) => {
    const r = await importRoute(send("POST", { trades }, cookie));
    return { status: r.status, body: (await r.json()) as PaperImportResponse };
  };
  beforeEach(() => {
    market.prices.BTCUSDT = [[0, 100], [START - 5 * HOUR, 110], [START - 2 * HOUR, 104]];
  });

  it("works every price out again and keeps the order of events", async () => {
    const closed = guest({}, 6 * HOUR, [{ kind: "close", at: Date.now() - 4 * HOUR, actionId: randomUUID(), percent: 100 }]);
    const running = guest({ stop: "90" }, 3 * HOUR, [{ kind: "edit", at: Date.now() - HOUR, stop: "101" }]);
    const { body } = await bring([closed, running]);
    expect(body).toMatchObject({ imported: 2, skipped: 0, guestImported: true });
    expect(find(body, closed.id)).toMatchObject({ entry: "100.02", status: "closed", imported: true });
    expect(find(body, closed.id).fills[1].price).toBe("109.97");
    expect(find(body, running.id)).toMatchObject({ entry: "110.03", stop: "101", firstStop: "90", status: "open" });
  });
  it("happens once, even when sent five times together", async () => {
    const trades = [guest({}, HOUR), guest({ side: "short" }, HOUR)];
    const all = await Promise.all(Array.from({ length: 5 }, () => bring(trades)));
    expect(all.map((a) => a.status)).toEqual(Array(5).fill(200));
    expect(all.reduce((n, a) => n + a.body.imported, 0)).toBe(2);
    expect((await bring([guest({}, HOUR)])).body.imported).toBe(0);
    expect(await getDb().$count(paperTrades)).toBe(2);
    // Not even a reset opens the door again.
    await resetRoute(send("POST", { confirm: true }, ann));
    expect((await bring(trades)).body.imported).toBe(0);
  });
  it("cannot bring invented profits, future trades or money that was not there", async () => {
    const forged = { ...guest({}, HOUR), entry: "1", realised: "50000", fills: [{ pnl: "50000" }] };
    const future = guest({}, -HOUR);
    const tooBig = guest({ margin: "9500" }, 30 * MINUTE);
    const wrongSide = guest({ stop: "200" }, HOUR);
    const { body } = await bring([forged, future, tooBig, wrongSide]);
    expect(body).toMatchObject({ imported: 1, skipped: 3 });
    expect(Number(body.account.balance)).toBeLessThanOrEqual(10000);
  });
  it("joins an account that already has trades", async () => {
    await ok(open({ symbol: "ETHUSDT" }));
    const { body } = await bring([guest({}, HOUR)]);
    expect(body.account.active).toHaveLength(2);
    expect(body.account.curve.at(-1)!.balance).toBe(body.account.balance);
  });
  it("saves nothing if the exchange is down, so it can be tried again", async () => {
    market.down = true;
    const trades = [guest({}, HOUR)];
    expect((await bring(trades)).status).toBe(502);
    market.down = false;
    expect((await bring(trades)).body.imported).toBe(1);
  });
});

describe("the rest of the account", () => {
  it("is in the export and gone after deletion", async () => {
    vi.useRealTimers();
    const emails = captureEmails();
    const cookie = await signIn(emails, "leaving@example.com");
    const id = randomUUID();
    await ok(open({ stop: "90" }, { id, cookie }));
    const data = await (await exportRoute(get("/", cookie))).json();
    expect(data.paperTrading.trades[0]).toMatchObject({ id, stop: "90", fills: [{ kind: "entry" }] });
    expect((await (await exportRoute(get("/", bob))).json()).paperTrading).toBeNull();
    const rows = async () => (await getDb().$count(paperTrades, eq(paperTrades.id, id))) + (await getDb().$count(paperFills, eq(paperFills.tradeId, id)));
    expect(await rows()).toBe(2);
    await deleteAccount(post("/", { confirm: true }, cookie));
    expect(await rows()).toBe(0);
    expect(await getDb().$count(paperAccounts)).toBe(0);
  });
  it("tells which trades are in the journal already", async () => {
    const id = randomUUID();
    await ok(open({}, { id }));
    later(MINUTE);
    const t = find(await ok(close(id)), id);
    expect((await read()).inJournal).toEqual([]);
    const entry = { market: "BTC/USDT", direction: "long", openedAt: t.openedAt, closedAt: t.closedAt, entry: t.entry, exit: t.fills[1].price, stop: null, amount: null, fees: null, setup: null, mistakes: [], note: null, signalId: null, paper: true };
    const saved = await putJournal(send("PUT", entry, ann), ctx(id));
    expect(saved.status, await saved.clone().text()).toBe(200);
    expect((await read()).inJournal).toEqual([id]);
    expect((await read(bob)).inJournal).toEqual([]);
  });
});

describe("the emergency switch", () => {
  afterEach(() => setFlag("test", "paper_saves", true));

  it("stops every write, and a stop passed in the meantime fills once, at the right price, when it is on again", async () => {
    const [id, twin] = [randomUUID(), randomUUID()];
    await ok(open({ stop: "95" }, { id }));
    await ok(open({ stop: "95" }, { id: twin, cookie: bob }));
    const all = async () => [await getDb().select().from(paperTrades).orderBy(paperTrades.id), await getDb().select().from(paperFills).orderBy(paperFills.tradeId, paperFills.number), await getDb().select().from(paperAccounts).orderBy(paperAccounts.userId)];
    await setFlag("test", "paper_saves", false);
    const before = await all();
    move(94.99, 5 * MINUTE);
    move(100, 10 * MINUTE);
    later(HOUR);

    const off = await read();
    expect(off).toMatchObject({ upToDate: false, account: { active: [{ id, status: "open" }] } });
    expect((await historyRoute(get("/api/paper/history", ann))).status).toBe(200);
    const writes = [
      open(), edit(id, { stop: "96" }), close(id), cancel(id),
      closeAllRoute(send("POST", { actionId: randomUUID() }, ann)),
      resetRoute(send("POST", { confirm: true }, ann)),
      importRoute(send("POST", { trades: [] }, ann)),
    ];
    for (const r of await Promise.all(writes)) {
      expect(r.status).toBe(503);
      expect((await r.json()).error.code).toBe("SWITCHED_OFF");
    }
    expect(await all()).toEqual(before);

    await setFlag("test", "paper_saves", true);
    const on = await Promise.all([read(), read(), read()]);
    const again = await read();
    expect(on.some((r) => r.upToDate)).toBe(true);
    const mine = find(again, id);
    expect(mine).toMatchObject({ status: "closed" });
    expect(kinds(mine)).toEqual(["entry", "stop"]);

    // The same trade, looked at while the switch was never off, gives the same fill.
    const theirs = find(await read(bob), twin);
    expect(mine.fills.map(({ price, at }) => ({ price, at }))).toEqual(theirs.fills.map(({ price, at }) => ({ price, at })));
    expect(Number(mine.fills[1].price)).toBeLessThanOrEqual(95);
    expect(Number(mine.fills[1].price)).toBeGreaterThan(94);
  });
});
