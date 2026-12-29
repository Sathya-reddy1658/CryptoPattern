"use client";

import { createContext, useContext } from "react";
import type { Candle } from "@/lib/contracts";
import { useLivePrice, useLiveState } from "@/lib/live-prices";
import { binanceCandles } from "@/lib/live-prices/feeds";
import type { FilmStep } from "@/lib/paper/shape";
import { act, dismissMoment, reset } from "@/lib/paper/session";

/*
 * Who answers the trade list, the lines and the messages. Normally the live practice account. Market replay puts its
 * own day in between, so both screens are the same parts.
 */
export interface PaperHost {
  act: typeof act;
  reset: typeof reset;
  dismissMoment: typeof dismissMoment;
  /** Past candles for playing a finished trade again. */
  candles: (symbol: string, step: FilmStep, from: number, to: number) => Promise<Candle[]>;
  /** The price on the replay chart. Null means live prices. */
  replay: { price: number } | null;
}
const LIVE: PaperHost = { act, reset, dismissMoment, candles: (symbol, step, startTime, endTime) => binanceCandles(symbol, step, { startTime, endTime, limit: 500 }), replay: null };
const Host = createContext(LIVE);
export const PaperHostProvider = Host.Provider;
export const usePaperHost = () => useContext(Host);

/** The price of a coin, live or in the replay. */
export function useCoinPrice(symbol: string, every = false): number | null {
  const { replay } = usePaperHost();
  const live = useLivePrice(replay ? null : symbol, every);
  return replay ? replay.price : (live?.price ?? null);
}
export function useIsCurrent(): boolean {
  const { replay } = usePaperHost();
  const { status } = useLiveState();
  return replay !== null || status === "live";
}
