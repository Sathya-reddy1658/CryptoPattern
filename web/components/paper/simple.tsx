"use client";

import { useState } from "react";
import { AIMS, riskShare, ROOM, type Room } from "@/lib/paper/simple";
import { readNumber } from "@/lib/ui/money";
import { share, showPrice, usdt } from "./format";
import type { Order } from "./order";
import { Icon, Term } from "./parts";
import { put, type PaperWords } from "./words";

export interface PanelProps {
  order: Order;
  market: number | null;
  balance: string;
  swing: () => number;
  /** From the saved PRO settings, otherwise 1. */
  riskPercent: string;
  busy: boolean;
  /** The practice account is still on its way. */
  opening?: boolean;
  /** From the server or the engine, after a tap. */
  refusal: string | null;
  stale: boolean;
  onPlace: () => void;
  words: PaperWords;
}

/** The exact numbers behind the shape, for whoever wants to type them. The trade is placed below the chart. */
export function Adjust({ order, market, balance, onDone, words: w }: PanelProps & { onDone: () => void }) {
  const { draft: d, setDraft, plan, aim, room } = order;
  /** What is being typed. Otherwise the field follows the shape. */
  const [own, setOwn] = useState<string | null>(null);
  const away = plan.entry ? Math.abs(Number(d.stop) / plan.entry - 1) : 0;
  const typeOwn = (text: string) => {
    setOwn(text);
    const n = readNumber(text);
    setDraft((old) => ({ ...old, amount: n > 0 ? riskShare(n, balance) : "" }));
  };
  return (
    <form
      className="paper-adjust"
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
    >
      <label className="paper-field">
        <span>{w.lose}</span>
        <span className="paper-value">
          <input inputMode="decimal" autoComplete="off" aria-label={w.otherLabel} value={own ?? String(Number(((Number(balance) * Number(d.amount)) / 100).toFixed(2)) || "")} onChange={(e) => typeOwn(e.target.value)} onBlur={() => setOwn(null)} className="num" />
          <small>USDT</small>
        </span>
      </label>

      <div className="grid gap-1">
        <label className="paper-field">
          <span>{w.wrong}</span>
          <span className="paper-value">
            <input inputMode="decimal" autoComplete="off" aria-label={w.stop} value={d.stop} onChange={(e) => setDraft((old) => ({ ...old, stop: e.target.value }))} className="num" />
            <small className="num">{away > 0 && share(away, 2).replace("+", "")}</small>
          </span>
        </label>
        <div role="group" aria-label={w.room} className="paper-picks">
          {(Object.keys(ROOM) as Room[]).map((r) => (
            <button key={r} type="button" aria-pressed={room === r} disabled={market === null} onClick={() => order.setRoom(r)}>
              {w.rooms[r]}
            </button>
          ))}
        </div>
        {order.rough && <p className="paper-hint">{w.roomWait}</p>}
      </div>

      <div className="grid gap-1">
        <p className="paper-field">
          <span>{w.aim}</span>
        </p>
        <div role="group" aria-label={w.aim} className="paper-picks">
          {AIMS.map((n) => (
            <button key={n} type="button" aria-pressed={aim === n} onClick={() => order.setAim(n)} className="num">
              {put(w.aimOne, { n })}
            </button>
          ))}
        </div>
        {aim === null && <p className="paper-hint">{w.aimOwn}</p>}
      </div>

      <details>
        <summary className="flex min-h-11 items-center justify-between font-semibold">
          {w.behindSimple} <Icon name="down" className="paper-fold size-4" />
        </summary>
        <dl className="paper-sum num">
          <Row name={w.size} value={`${usdt(plan.value)} USDT`} />
          <Row name={w.leverage} term="leverage" value={`${d.leverage}x`} words={w} />
          <Row name={w.setAside} term="margin" value={`${usdt(plan.margin)} USDT`} words={w} />
          <Row name={w.liquidation} term="liquidation" value={plan.liquidation === null ? w.none : showPrice(plan.liquidation)} words={w} />
          <Row name={w.fee} value={`${usdt(plan.entryFee)} USDT`} />
        </dl>
        <p className="paper-hint">{w.feesIn}</p>
      </details>
      <button type="button" className="paper-link justify-self-start" onClick={() => order.setMode("full")}>
        {w.allOrders}
      </button>
      <button type="submit" className="paper-quiet paper-only-phone">
        {w.done}
      </button>
    </form>
  );
}

export function Row({ name, value, tone = "", term, words }: { name: string; value: string; tone?: string; term?: string; words?: PaperWords }) {
  return (
    <div>
      <dt>{term && words ? <Term id={term} words={words}>{name}</Term> : name}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  );
}
