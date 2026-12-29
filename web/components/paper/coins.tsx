"use client";

import { useEffect, useRef, useState } from "react";
import { useLivePrice, useLiveState, type LivePrice } from "@/lib/live-prices";
import { coinOf, share, showPrice, toneOf } from "./format";
import type { PaperWords } from "./words";

/** Remembers the price before, so a change can flash in its direction. */
export function useMoves(live: LivePrice | null) {
  const [seen, setSeen] = useState<{ price: number; up: boolean | null } | null>(null);
  if (live && live.price !== seen?.price) setSeen({ price: live.price, up: seen ? live.price > seen.price : null });
  return seen;
}

function CoinRow({ symbol, current, onPick }: { symbol: string; current: boolean; onPick: (symbol: string) => void }) {
  const row = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    seen.observe(row.current!);
    return () => seen.disconnect();
  }, []);
  // Only rows on the screen ask for prices.
  const live = useLivePrice(visible ? symbol : null);
  const moved = useMoves(live);
  return (
    <li>
      <button ref={row} type="button" aria-current={current || undefined} onClick={() => onPick(symbol)} className="paper-coin">
        <span className="min-w-0 leading-tight">
          <b>{coinOf(symbol)}</b>
          <span className="block truncate text-sm text-muted">{NAMES[coinOf(symbol)]}</span>
        </span>
        <span className="num text-right leading-tight">
          <span key={moved?.price} className={`font-semibold ${moved?.up === true ? "paper-tick-up" : moved?.up === false ? "paper-tick-down" : ""}`}>
            {live ? showPrice(live.price) : <i aria-hidden className="paper-blank" />}
          </span>
          <span className={`block text-sm font-semibold ${toneOf(live?.change24h ?? 0)}`}>{live?.change24h != null ? share(live.change24h, 2) : " "}</span>
        </span>
      </button>
    </li>
  );
}

export function CoinList({ coins, current, onPick, words: w }: { coins: readonly string[]; current: string; onPick: (symbol: string) => void; words: PaperWords }) {
  const { status } = useLiveState();
  const [text, setText] = useState("");
  const want = text.trim().toUpperCase();
  const shown = coins.filter((s) => coinOf(s).includes(want) || (NAMES[coinOf(s)] ?? "").toUpperCase().includes(want));
  return (
    <>
      <div className="p-2">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && shown[0] && onPick(shown[0])}
          aria-label={w.search}
          placeholder={w.search}
          className="paper-input"
          autoComplete="off"
        />
      </div>
      <ul className={`min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 ${status === "reconnecting" || status === "paused" ? "opacity-60" : ""}`}>
        {shown.map((s) => (
          <CoinRow key={s} symbol={s} current={s === current} onPick={onPick} />
        ))}
        {shown.length === 0 && <li className="px-4 py-6">{w.noCoin}</li>}
      </ul>
    </>
  );
}

/** So people can search by name too. */
export const NAMES: Record<string, string> = {
  BTC: "Bitcoin", ETH: "Ethereum", BNB: "BNB", SOL: "Solana", XRP: "Ripple", ADA: "Cardano", DOGE: "Dogecoin", TRX: "Tron",
  LINK: "Chainlink", AVAX: "Avalanche", LTC: "Litecoin", DOT: "Polkadot", SUI: "Sui", NEAR: "Near", APT: "Aptos", ARB: "Arbitrum",
  OP: "Optimism", POL: "Polygon", ATOM: "Cosmos", UNI: "Uniswap", BCH: "Bitcoin Cash", ETC: "Ethereum Classic", AAVE: "Aave", INJ: "Injective",
};
