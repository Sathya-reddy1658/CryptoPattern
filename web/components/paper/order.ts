import { useEffect, useEffectEvent, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { PaperOrderType, PaperTrade } from "@/lib/contracts";
import { firstPrice, orderOf, planOf, reshaped, suggest, type Draft, type Plan } from "@/lib/paper/plan";
import { MAX_LEVERAGE } from "@/lib/paper/rules";
import { targetFor } from "@/lib/paper/simple";
import type { PaperHost } from "./host";
import { prefs } from "./prefs";

/*
 * One planned trade, for live prices and for Market replay. The ticket and the lines on the chart both read and write
 * this draft, so they can never say different things.
 */

interface Input {
  symbol: string;
  market: number | null;
  money: { balance: string; available: string };
  /** How far the price usually moves, from the candles on the chart. 0 while they are still loading. */
  swing: () => number;
  act: PaperHost["act"];
}

export interface Order {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  plan: Plan;
  /** Buy or sell has been chosen, so there is something to plan. */
  chosen: boolean;
  /** The first time it also fills in a stop loss and a take profit. Later it turns the trade round. */
  choose: (side: Draft["side"]) => void;
  retype: (type: PaperOrderType) => void;
  /** Puts a stop loss or a take profit at a sensible first place. */
  suggest: (kind: "stop" | "target") => void;
  /** Takes a ready trade from a signal or a link. */
  fill: (make: (base: Draft) => Draft) => void;
  clear: () => void;
  place: () => Promise<PaperTrade["type"] | null>;
}

const NOTHING = { type: "market" as const, price: "", stop: "", targets: [], trail: true, signalId: null, setup: null };
const empty = (symbol: string): Draft => {
  const p = prefs.get();
  return { ...NOTHING, symbol, side: "long", sizing: p.sizing, amount: p.amount, leverage: Math.min(MAX_LEVERAGE, p.leverage) };
};
/** A stop where this coin usually does not get by chance, and a target worth twice what the stop costs. */
const withExits = (d: Draft, market: number, move: number): Draft => {
  const bare = { ...d, stop: "", targets: [] };
  const next = { ...bare, stop: suggest(bare, "stop", market, move) };
  const target = targetFor(next, market);
  return { ...next, targets: target === null ? [] : [target] };
};

export function useOrder({ symbol, market, money, swing, act }: Input): Order {
  const [draft, setRaw] = useState<Draft>(() => empty(symbol));
  const [chosen, setChosen] = useState(false);
  /** Stop and target were placed before the candles were here, so nobody knew how far this coin moves. */
  const [rough, setRough] = useState(false);
  /** One id for one planned trade: sending it again never opens a second. */
  const [orderId, setOrderId] = useState(() => crypto.randomUUID());
  const plan = useMemo(() => planOf(draft, market, money), [draft, market, money]);

  const setDraft: Order["setDraft"] = (next) => {
    const changed = typeof next === "function" ? next(draft) : next;
    // From now on they are the person's own.
    if (changed.stop !== draft.stop || changed.targets.join() !== draft.targets.join()) setRough(false);
    setRaw(changed);
  };
  const settle = useEffectEvent(() => {
    const move = swing();
    if (market === null || move === 0) return;
    setRough(false);
    setRaw(withExits(draft, market, move));
  });
  useEffect(() => {
    if (!rough) return;
    const every = setInterval(() => settle(), 150);
    return () => clearInterval(every);
  }, [rough]);

  const start = (d: Draft) => {
    if (market === null) return;
    const move = swing();
    const price = d.type === "market" ? "" : d.price || firstPrice(d.type, d.side, market, move);
    setRough(move === 0);
    setRaw(withExits({ ...d, price }, market, move));
    setChosen(true);
  };
  const choose = (side: Draft["side"]) => {
    if (market === null) return;
    if (chosen) setRaw(reshaped(draft, { side }, market, swing()));
    else start({ ...draft, side });
  };
  const retype = (type: PaperOrderType) => {
    if (chosen && market !== null) setRaw(reshaped(draft, { type }, market, swing()));
    else setRaw({ ...draft, type, price: "" });
  };
  const add: Order["suggest"] = (kind) => {
    if (market === null) return;
    const price = kind === "target" && draft.targets.length === 0 ? targetFor(draft, market) : null;
    const at = price ?? suggest(draft, kind, market, swing());
    setDraft({ ...draft, ...(kind === "stop" ? { stop: at } : { targets: [...draft.targets, at] }) });
  };
  const clear = () => {
    setRaw({ ...draft, ...NOTHING });
    setRough(false);
    setChosen(false);
  };
  const place = async () => {
    if (!(await act("open", (c) => c.open(orderId, orderOf(draft, plan))))) return null;
    setOrderId(crypto.randomUUID());
    prefs.set({ ...prefs.get(), sizing: draft.sizing, amount: draft.amount, leverage: draft.leverage });
    clear();
    return draft.type;
  };
  const fill: Order["fill"] = (make) => {
    const next = make(draft);
    if (next.stop === "" && next.targets.length === 0) return start(next);
    setRaw(next);
    setRough(false);
    setChosen(true);
  };

  return { draft, setDraft, plan, chosen, choose, retype, suggest: add, fill, clear, place };
}
