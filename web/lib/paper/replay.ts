import type { PaperGuestTrade, PaperTrade } from "@/lib/contracts";
import {
  cancelTrade,
  closeTrade,
  editTrade,
  followTrade,
  isActive,
  PaperProblem,
  placeTrade,
  type CandleSource,
} from "./engine";

const GAP_MS = 5 * 60_000;

/** The market price at a past moment: the second it falls in, or the first trade after an outage. */
async function priceAt(source: CandleSource, at: number): Promise<string | null> {
  const second = Math.floor(at / 1000) * 1000;
  const c = (await source.range("1s", second, second + 1000))[0] ?? (await source.next("1s", second));
  if (!c || c.openTime - at > GAP_MS) return null;
  return String(c.openTime <= at ? c.close : c.open);
}

/**
 * Lives a guest's trade again from what they did and when. Every price comes from `source`, never from the guest.
 * Null if it could not have happened.
 */
export async function replayTrade({ id, order, at, actions }: PaperGuestTrade, until: number, source: CandleSource): Promise<PaperTrade | null> {
  try {
    const market = await priceAt(source, at);
    if (market === null) return null;
    let trade = placeTrade(id, order, { market, at });
    for (const action of [...actions].sort((a, b) => a.at - b.at)) {
      if (action.at < at) continue;
      trade = await followTrade(trade, action.at, source);
      if (!isActive(trade)) break;
      try {
        if (action.kind === "cancel") trade = cancelTrade(trade, action.at);
        else {
          const price = await priceAt(source, action.at);
          if (price === null) continue;
          const now = { market: price, at: action.at };
          if (action.kind === "close") trade = closeTrade(trade, action.percent, now, action.actionId);
          else trade = editTrade(trade, { price: action.price, stop: action.stop, targets: action.targets, trail: action.trail }, now);
        }
      } catch (error) {
        // A change that no longer fits, by a hair, is left out. The trade goes on without it.
        if (!(error instanceof PaperProblem)) throw error;
      }
    }
    return { ...(await followTrade(trade, until, source)), imported: true };
  } catch (error) {
    if (error instanceof PaperProblem) return null;
    throw error;
  }
}
