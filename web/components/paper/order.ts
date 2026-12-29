import { useEffect, useEffectEvent, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { PaperTrade } from "@/lib/contracts";
import { orderOf, planOf, type Draft, type Plan } from "@/lib/paper/plan";
import { MAX_LEVERAGE } from "@/lib/paper/rules";
import { resized, simplify, stopFor, type Room } from "@/lib/paper/simple";
import type { PaperHost } from "./host";
import { prefs, savedAim, type Mode } from "./prefs";

/*
 * One planned trade, for live prices and for Market replay. The simple and the full panel show the same plan. The simple
 * one leaves leverage and the target to lib/paper/simple.ts.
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
  mode: Mode;
  setMode: (mode: Mode) => void;
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  plan: Plan;
  /** Times the risk. Null when the person, a signal or a link has put the target somewhere. */
  aim: number | null;
  setAim: (aim: number) => void;
  /** Null when the stop was dragged or typed. */
  room: Room | null;
  setRoom: (room: Room) => void;
  /** The stop stands at the smallest distance until the candles are here. Then it moves to the right one. */
  rough: boolean;
  /** Starts pulling the size on the chart. The answer takes the new width as a multiple of the first one. */
  pull: () => (factor: number, way?: 1 | -1) => void;
  /** Up or down has been chosen, so there is something to plan. */
  chosen: boolean;
  choose: (side: Draft["side"]) => void;
  /** Takes a ready trade from a signal or a link. */
  fill: (make: (base: Draft) => Draft) => void;
  clear: () => void;
  place: () => Promise<PaperTrade["type"] | null>;
}

const empty = (symbol: string): Draft => {
  const p = prefs.get();
  return { symbol, side: "long", type: "market", price: "", sizing: p.sizing, amount: p.amount, leverage: Math.min(MAX_LEVERAGE, p.leverage), stop: "", targets: [], trail: true, signalId: null, setup: null };
};

export function useOrder({ symbol, market, money, swing, act }: Input): Order {
  const { mode } = prefs.use();
  const [draft, setRaw] = useState<Draft>(() => empty(symbol));
  const [aim, setAimRaw] = useState<number | null>(savedAim);
  const [room, setRoomRaw] = useState<Room | null>("normal");
  const [chosen, setChosen] = useState(false);
  const [guessed, setGuessed] = useState(false);
  /** One id for one planned trade: sending it again never opens a second. */
  const [orderId, setOrderId] = useState(() => crypto.randomUUID());

  const simple = mode === "simple";
  // The simple panel measures the size by the risk. Somebody who used amounts before starts at 1%.
  const asked = useMemo(() => (simple && draft.sizing !== "risk" ? { ...draft, sizing: "risk" as const, amount: "1" } : draft), [simple, draft]);
  const used = useMemo(() => (simple && chosen ? simplify(asked, aim, market, money) : asked), [simple, chosen, asked, aim, market, money]);
  const plan = useMemo(() => planOf(used, market, money), [used, market, money]);

  /** Changes what is on the screen. In the simple panel a moved stop or target is from then on the person's own. */
  const setDraft: Order["setDraft"] = (next) => {
    const changed = typeof next === "function" ? next(used) : next;
    if (simple) {
      if (changed.stop !== used.stop) setRoomRaw(null);
      if (changed.targets.join() !== used.targets.join()) setAimRaw(null);
    }
    setRaw(changed);
  };
  const setMode = (next: Mode) => {
    if (next === mode) return;
    // The plan goes along, so nothing on the chart jumps.
    setRaw(used);
    if (next === "simple") {
      setChosen(used.stop !== "");
      if (used.targets.length > 0) setAimRaw(null);
      setRoomRaw(null);
    }
    prefs.set({ ...prefs.get(), mode: next });
  };
  const setRoom = (next: Room) => {
    if (market === null) return;
    const move = swing();
    setRoomRaw(next);
    setGuessed(move === 0);
    setRaw({ ...used, stop: stopFor(used, market, move, next) });
  };
  // Chosen before the candles arrived: place the stop again as soon as they are here, unless it was moved by hand.
  const rough = simple && chosen && guessed && room !== null;
  const settle = useEffectEvent(() => {
    if (room !== null && swing() > 0) setRoom(room);
  });
  useEffect(() => {
    if (!rough) return;
    const every = setInterval(() => settle(), 150);
    return () => clearInterval(every);
  }, [rough]);
  const choose = (side: Draft["side"]) => {
    if (market === null || (chosen && side === draft.side)) return;
    const fresh: Draft = { ...asked, side, type: "market", price: "", stop: "", targets: [], signalId: null, setup: null };
    const next = room ?? "normal";
    const move = swing();
    setGuessed(move === 0);
    setRoomRaw(next);
    setAimRaw(aim ?? savedAim());
    setRaw({ ...fresh, stop: stopFor(fresh, market, move, next) });
    setChosen(true);
  };
  const pull: Order["pull"] = () => {
    const first = used;
    let last = first.amount;
    return (factor, way) => {
      const amount = resized(first, factor, money.balance, way);
      // Most movements of a finger do not reach the next step, and then there is nothing to work out.
      if (amount === last) return;
      last = amount;
      setDraft((old) => ({ ...old, amount }));
    };
  };
  const clear = () => {
    setRaw({ ...asked, type: "market", price: "", stop: "", targets: [], signalId: null, setup: null });
    setRoomRaw("normal");
    setAimRaw(savedAim());
    setChosen(false);
  };
  const place = async () => {
    if (!(await act("open", (c) => c.open(orderId, orderOf(used, plan))))) return null;
    setOrderId(crypto.randomUUID());
    prefs.set({ ...prefs.get(), sizing: used.sizing, amount: used.amount, ...(simple ? aim !== null && { aim } : { leverage: used.leverage }) });
    clear();
    return used.type;
  };

  return {
    mode, setMode, draft: used, setDraft, plan, aim, setAim: setAimRaw, room, setRoom, rough, pull, chosen, choose, clear, place,
    fill: (make) => {
      const next = make(asked);
      setRaw(next);
      setChosen(next.stop !== "");
      setRoomRaw(null);
      setAimRaw(next.targets.length > 0 ? null : savedAim());
    },
  };
}
