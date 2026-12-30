"use client";

import { useState } from "react";
import type { Ohlc } from "@/lib/ui/chart";
import { Plot, Rule, scaleY } from "./bars";
import { End, Pull, signed, Sums } from "./hands";

export type TradeWords = { hand: string; now: string; entry: string; stop: string; end: string; why: string; tag: string; alt: string };
/** A real trade, candle by candle. It starts at the close of candle `from` and ends at the price `exit` in candle `out`. */
export function RunTrade({ w, candles, from, out, entry, stop, exit, short, amount, cost, room = [0, 0] }: { w: TradeWords; candles: Ohlc[]; from: number; out: number; entry: number; stop: number; exit: number; short?: string; amount: number; cost: number; room?: [number, number] }) {
  const [n, setN] = useState(from);
  const price = n >= out ? exit : candles[n].close;
  const result = amount * (((short ? entry - price : price - entry) / entry) - cost);
  const [low, high] = [Math.min(stop, ...candles.map((c) => c.low)), Math.max(stop, ...candles.map((c) => c.high))];
  const air = (high - low) * 0.06;
  const y = scaleY(low - air - room[0], high + air + room[1], 320);
  const label = (p: number, ink: string, text: string, above: boolean) => (
    <span data-ink={ink} className={above ? "above" : ""} style={{ top: `${(y(p) / 320) * 100}%`, left: 0 }}>
      {text}
    </span>
  );
  return (
    <figure className="run side">
      <div aria-live="polite">
        <Sums rows={[{ name: w.now, sum: signed(result), ink: result < 0 ? "down" : "up" }]} />
      </div>
      {short && <p className="note run-bet">{short}</p>}
      <div className="lined num">
        <Plot
          of={candles}
          n={n + 1}
          y={y}
          alt={w.alt}
          front={(at) => (
            <>
              <Rule d={`M0 ${at.y(entry)}H620`} ink="#f6f1e8" dashed />
              <Rule d={`M0 ${at.y(stop)}H620`} ink="var(--down)" dashed={n < out} />
            </>
          )}
        />
        {label(entry, "", w.entry, !short)}
        {label(stop, "down", w.stop, !!short)}
      </div>
      <Pull name={w.hand} say={signed(result)} min={from} max={out} step={1} value={n} on={setN} />
      <p className="note">{w.tag}</p>
      <End end={w.end} why={w.why} />
    </figure>
  );
}
