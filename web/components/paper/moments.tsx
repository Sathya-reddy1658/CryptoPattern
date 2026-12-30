"use client";

import { useEffect } from "react";
import type { Locale, PaperTrade } from "@/lib/contracts";
import { dismissAway, type Moment, type PaperState } from "@/lib/paper/session";
import { ifStopped, ifTargets } from "@/lib/paper/simple";
import { JournalButton, Verdict } from "./desk";
import { coinOf, showPrice, signed } from "./format";
import { usePaperHost } from "./host";
import { Icon } from "./parts";
import { put, type PaperWords } from "./words";

/** A single take profit needs no number. */
const which = ({ trade: t, fill: f }: Moment) => (t.targets.length > 1 ? (f.target ?? "") : "");

/** The last fill of a finished trade is the end of its story. */
export const ends = ({ trade: t, fill: f }: Moment) => t.status === "closed" && f.number === t.fills.length;

function sentence({ trade: t, fill: f }: Moment, w: PaperWords): string {
  const price = showPrice(Number(f.price));
  const values = { side: t.side === "long" ? w.long : w.short, coin: coinOf(t.symbol), price };
  if (f.kind === "entry") {
    const [risk, reward] = [ifStopped(t), ifTargets(t)];
    const plan = risk === null ? "" : reward === null ? put(w.onlyRisk, { risk: signed(risk) }) : put(w.sofar, { risk: signed(risk), reward: signed(reward) });
    return `${put(f.seenOn === "live" ? w.why.entryMarket : w.why.entryWait, values)} ${plan}`;
  }
  const part = signed(Number(f.pnl) - Number(f.fee));
  if (f.kind === "target") return put(w.why.target, { price, share: Math.round((Number(f.qty) / Number(t.qty)) * 100), result: part });
  return put(w.why.manual, { price, result: part });
}

const TONE = (m: Moment) => (m.fill.kind === "entry" ? "gold" : Number(ends(m) ? m.trade.realised : m.fill.pnl) >= 0 ? "up" : "down");

/**
 * What just happened, in a corner of the chart. A trade that ended stays until it is read, with one honest sentence and
 * one way on: the journal.
 */
export function MomentBox({ moments, state, locale, onWatch, words: w }: { moments: Moment[]; state: PaperState; locale: Locale; onWatch: (t: PaperTrade) => void; words: PaperWords }) {
  const { dismissMoment, replay } = usePaperHost();
  const ended = moments.filter(ends);
  const finished = ended.at(-1);
  const m = finished ?? moments.at(-1);
  const keys = moments.map((x) => x.key).join();
  const stays = finished !== undefined;
  useEffect(() => {
    if (!keys || stays) return;
    const timer = setTimeout(() => keys.split(",").forEach(dismissMoment), 8_000);
    return () => clearTimeout(timer);
  }, [keys, stays, dismissMoment]);
  if (!m) return null;
  const several = ended.length > 1;
  const close = () => moments.forEach((x) => dismissMoment(x.key));
  const { fill, trade } = m;
  // The list of positions already shows a trade that has just opened, so this is only for a screen reader.
  if (fill.kind === "entry")
    return (
      <p role="status" className="sr-only">
        {sentence(m, w)}
      </p>
    );
  return (
    <div role="status" key={m.key} data-tone={TONE(m)} className="paper-moment">
      <div className="flex items-start gap-3">
        <p className="display flex-1">
          {several ? put(w.several, { n: ended.length }) : `${coinOf(trade.symbol)}: ${put(w.moments[fill.kind], { n: which(m) })}`}
        </p>
        <button type="button" aria-label={w.close} onClick={close} className="paper-tool -mr-3 -mt-3">
          <Icon name="close" className="size-4" />
        </button>
      </div>
      {!several && ends(m) ? <Verdict t={trade} words={w} /> : <p>{several ? put(w.severalText, { result: signed(ended.reduce((sum, x) => sum + Number(x.trade.realised), 0)) }) : sentence(m, w)}</p>}
      {!several && ends(m) && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="paper-quiet" onClick={() => onWatch(trade)}>
            {w.film.watch}
          </button>
          {!replay && <JournalButton t={trade} state={state} locale={locale} words={w} className="paper-quiet" />}
        </div>
      )}
    </div>
  );
}

/** What a line that was just dropped means now. Short, because the person did it. */
export function MovedNote({ what, trade: t, onDone, words: w }: { what: "stop" | "target" | "order"; trade: PaperTrade; onDone: () => void; words: PaperWords }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 5_000);
    return () => clearTimeout(timer);
  }, [what, t.id, onDone]);
  const result = what === "stop" ? ifStopped(t) : what === "target" ? ifTargets(t) : null;
  return (
    // The new figure stands on the edge itself. Only a trade that can no longer lose is news.
    <p role="status" className={what === "stop" && result !== null && result >= 0 ? "paper-moved" : "sr-only"}>
      {result === null ? w.moved.order : what === "target" ? put(w.moved.target, { n: signed(result) }) : result >= 0 ? w.moved.stopFree : put(w.moved.stop, { n: signed(result) })}
    </p>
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
              {put(w.awayLine[fill.kind], { coin: coinOf(trade.symbol), price: showPrice(Number(fill.price)), n: which({ key, trade, fill }) })}
              {fill.kind !== "entry" && <b className="ml-2">{signed(Number(fill.pnl) - Number(fill.fee))} USDT</b>}
            </li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={dismissAway} className="paper-quiet">
        {w.nice}
      </button>
    </aside>
  );
}
