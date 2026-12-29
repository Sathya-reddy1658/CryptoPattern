/**
 * Example signals for local work, from a terminal:
 *   npm run signals:sample              replace the examples with new ones, in every status
 *   npm run signals:sample -- --clear   only remove them
 *
 * The prices are real and the outcomes are found by the real tracker. The plans are random: nobody made these
 * calls, so every one is marked as an example. Refuses to run anywhere but on your own computer.
 */
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { closeDb, getDb } from "@/db/client";
import type { Candle, SignalDirection, SignalEventKind, SignalStatus } from "@/lib/contracts";
import { audit } from "../audit";
import { isLocal } from "../local";
import type { CreatedPayload } from "../signals/hash";
import { advance } from "../signals/engine";
import { addNote, createSignal, loadSignal, readLog } from "../signals/log";
import { FEES_RATE, startState } from "../signals/state";
import { cancelSignal, closeSignalEarly, exchangeSource, trackAll } from "../signals/tracker";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const COINS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "BNBUSDT"];
const PATTERNS = ["bull-flag", "double-bottom", "head-and-shoulders", "ascending-triangle", null];

type Outcome = Extract<SignalStatus, "waiting" | "active" | "tp1" | "tp2"> | Exclude<SignalEventKind, "created" | "entry" | "tp1" | "tp2" | "note">;
/** How many of each. "cancelled" and "closed_early" start as waiting and active, then go through the owner's actions. */
const WANTED: Record<Outcome, number> = {
  waiting: 3,
  active: 3,
  tp1: 1,
  tp2: 1,
  tp3: 3,
  stopped: 5,
  breakeven: 3,
  trailing_stop: 2,
  expired: 1,
  cancelled: 1,
  closed_early: 1,
};

export async function clearExamples() {
  const log = await readLog();
  const real = log.filter((e) => e.kind === "created" && !(e.payload as CreatedPayload).example);
  if (real.length > 0) throw new Error(`The log has ${real.length} real signals, so nothing was changed. Real signals are never deleted.`);
  if (log.length === 0) return;
  await getDb().transaction(async (tx) => {
    // The log refuses deletes. Its guard is lifted only here, only for examples, only on this computer.
    await tx.execute(sql`alter table signal_log disable trigger user`);
    await tx.execute(sql`delete from signal_log`);
    await tx.execute(sql`alter table signal_log enable trigger user`);
    await tx.execute(sql`delete from signals`);
    await audit(tx, "cli", "signal.examples_cleared", { entries: log.length, hash: null });
  });
}

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

interface Example {
  plan: Omit<CreatedPayload, "salt">;
  createdAt: Date;
  outcome: Outcome;
}

/** Makes a random plan at a random past moment and lets the engine say how it ended. */
async function tryOne(cache: Map<string, Promise<Candle[]>>, now: number, recent: boolean): Promise<Example | null> {
  const symbol = pick(COINS);
  const source = exchangeSource(symbol, cache);
  const age = recent ? HOUR + Math.random() * 3 * DAY : 5 * DAY + Math.random() * 110 * DAY;
  const start = Math.floor((now - age) / HOUR) * HOUR;
  const [candle] = await source.range("1h", start, start + HOUR);
  if (!candle) return null;
  const market = candle.open;
  const direction: SignalDirection = pick(["long", "short"]);
  const sign = direction === "long" ? 1 : -1;
  const digits = Math.max(0, 4 - Math.floor(Math.log10(market)));
  const text = (n: number) => String(Number(n.toFixed(digits)));
  const entry = market * (1 - sign * (Math.random() * 0.02 - 0.003));
  const risk = entry * (0.01 + Math.random() * 0.03);
  const at = (r: number) => text(entry + sign * r * risk);
  const plan: Example["plan"] = {
    symbol,
    direction,
    timeframe: pick(["1h", "4h", "1d"] as const),
    pattern: pick(PATTERNS),
    entry: text(entry),
    stop: at(-1),
    targets: [at(1), at(2), at(3)],
    reason: "Example only. This is made-up sample text for testing the website, not a real call.",
    expiresAt: new Date(start + 7 * DAY).toISOString(),
    marketPrice: text(market),
    feesRate: FEES_RATE,
    example: true,
  };
  const to = Math.floor(now / 60_000) * 60_000 - 60_000;
  const { state, events } = await advance(startState({ ...plan, salt: "" }), Number(plan.marketPrice), start, to, source);
  const last = events.at(-1)?.kind;
  const outcome = state.finishedAt ? last : state.status;
  return { plan, createdAt: new Date(start), outcome: outcome as Outcome };
}

async function findExamples(): Promise<Example[]> {
  const need = { ...WANTED };
  const found: Example[] = [];
  const cache = new Map<string, Promise<Candle[]>>();
  const now = Date.now();
  const take = (example: Example, outcome: Outcome) => {
    need[outcome]--;
    found.push({ ...example, outcome });
  };
  for (let round = 0; round < 60 && Object.values(need).some((n) => n > 0); round++) {
    const recent = need.waiting + need.active + need.tp1 + need.tp2 + need.cancelled + need.closed_early > 0;
    const batch = await Promise.all(Array.from({ length: 6 }, (_, i) => tryOne(cache, now, recent && i % 2 === 0)));
    for (const example of batch) {
      if (!example) continue;
      if (need[example.outcome] > 0) take(example, example.outcome);
      else if (example.outcome === "waiting" && need.cancelled > 0) take(example, "cancelled");
      else if (example.outcome === "active" && need.closed_early > 0) take(example, "closed_early");
    }
  }
  const missing = Object.entries(need).filter(([, n]) => n > 0);
  if (missing.length > 0) console.warn(`The market did not give enough of: ${missing.map(([k]) => k).join(", ")}. Run it again for more.`);
  return found.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

async function main() {
  if (!isLocal())
    throw new Error("Refused. Example signals are only for your own computer: DATABASE_URL and SITE_URL must both point to localhost.");
  const onlyClear = process.argv.includes("--clear");
  if (onlyClear) {
    await clearExamples();
    return console.log("Example signals removed.");
  }
  console.log("Looking through real price history. This can take up to a minute.");
  const examples = await findExamples();
  await clearExamples();
  const ids = new Map<string, Outcome>();
  for (const { plan, createdAt, outcome } of examples) {
    const id = randomUUID();
    await createSignal("cli", id, plan, createdAt);
    ids.set(id, outcome);
  }
  const { failed } = await trackAll();
  if (failed > 0) throw new Error(`${failed} signals could not be checked. Run the command again.`);
  for (const [id, outcome] of ids) {
    if (outcome === "cancelled") await cancelSignal("cli", id, "Example: the setup is no longer valid.");
    if (outcome === "closed_early") await closeSignalEarly("cli", id, "Example: closed before a big news event.");
  }
  const [first] = ids.keys();
  if (first) await addNote("cli", first, "Example note.");
  const states = await Promise.all([...ids.keys()].map((id) => loadSignal(id)));
  const totals = Object.entries(Object.groupBy(states, (s) => s!.state.status)).map(([status, list]) => `${status} ${list!.length}`);
  console.log(`${ids.size} example signals added: ${totals.join(", ")}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
