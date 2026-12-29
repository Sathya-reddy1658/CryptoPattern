"use client";

import { useEffect } from "react";
import { dismissAway, type Moment } from "@/lib/paper/session";
import { coinOf, showPrice, signed, usdt } from "./format";
import { usePaperHost } from "./host";
import { put, type PaperWords } from "./words";

const TONE = { entry: "var(--gold)", target: "var(--up)", stop: "var(--down)", liquidation: "#c77dff", manual: "var(--room-2)" } as const;

function why({ trade: t, fill: f }: Moment, w: PaperWords): string {
  const price = showPrice(Number(f.price));
  const part = Number(f.pnl) - Number(f.fee);
  const values = { side: t.side === "long" ? w.long : w.short, coin: coinOf(t.symbol), price };
  if (f.kind === "entry") return put(f.seenOn === "live" ? w.why.entryMarket : w.why.entryWait, values);
  if (f.kind === "manual") return put(w.why.manual, { price, result: signed(part) });
  if (f.kind === "liquidation") return put(w.why.liquidation, { result: usdt(Math.abs(Number(t.realised))) });
  const total = signed(t.realised);
  if (f.kind === "target")
    return f.number === t.fills.length && t.status === "closed"
      ? put(w.why.targetLast, { price, result: total })
      : put(w.why.target, { price, share: Math.round((Number(f.qty) / Number(t.qty)) * 100), result: signed(part) });
  return put(Number(t.realised) > 0 ? w.why.stopWon : w.why.stop, { price, result: total });
}

/** One thing that just happened, large, with one plain line. Shown over the chart, where it happened. */
export function MomentBox({ moment, words: w }: { moment: Moment; words: PaperWords }) {
  const { key, fill } = moment;
  const { dismissMoment } = usePaperHost();
  const quick = fill.kind === "entry" || fill.kind === "manual";
  useEffect(() => {
    const timer = setTimeout(() => dismissMoment(key), quick ? 6_000 : 14_000);
    return () => clearTimeout(timer);
  }, [key, quick, dismissMoment]);
  return (
    <div role="status" data-kind={fill.kind} className="paper-moment" style={{ "--tone": TONE[fill.kind] } as React.CSSProperties}>
      <p className="display">{put(w.moments[fill.kind], { n: fill.target ?? "" })}</p>
      <p className="mt-2 font-semibold">{why(moment, w)}</p>
      <button type="button" onClick={() => dismissMoment(key)} className="mt-1 min-h-11 font-bold underline underline-offset-4">
        {w.nice}
      </button>
    </div>
  );
}

export function Away({ moments, words: w }: { moments: Moment[]; words: PaperWords }) {
  return (
    <aside className="paper-note flex flex-wrap items-start justify-between gap-3">
      <div>
        <b>{w.away}</b>
        <ul className="num mt-1">
          {moments.slice(-6).map(({ key, trade, fill }) => (
            <li key={key}>
              {put(w.awayLine[fill.kind], { coin: coinOf(trade.symbol), price: showPrice(Number(fill.price)), n: fill.target ?? "" })}
              {fill.kind !== "entry" && <b className="ml-2">{signed(Number(fill.pnl) - Number(fill.fee))} USDT</b>}
            </li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={dismissAway} className="chip">
        {w.nice}
      </button>
    </aside>
  );
}
