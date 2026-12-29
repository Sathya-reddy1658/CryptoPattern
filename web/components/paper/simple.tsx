"use client";

import { useState } from "react";
import { AIMS, RISKS, riskShare, ROOM, stopTooClose, type Room } from "@/lib/paper/simple";
import { readNumber } from "@/lib/ui/money";
import { coinOf, share, showPrice, usdt } from "./format";
import type { Order } from "./order";
import { Icon, Term } from "./parts";
import { problemText, put, type PaperWords } from "./words";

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

/** Which question the phone shows. A wide screen shows all of them. */
export type SimpleStep = 1 | 2 | 3;

/** Three questions, then what the answers mean in money. */
export function SimplePanel({ order, market, balance, riskPercent, busy, opening, refusal, stale, onPlace, step, onStep, words: w }: PanelProps & { step: SimpleStep; onStep: (step: SimpleStep) => void }) {
  const { draft: d, setDraft, plan, aim, room, chosen } = order;
  const [own, setOwn] = useState<string | null>(null);
  const coin = coinOf(d.symbol);
  const passed = chosen && d.type === "market" && stopTooClose(d, plan);
  const problem = passed ? null : (plan.problem ?? (stale ? "no-price" : null));
  const away = plan.entry ? Math.abs(Number(d.stop) / plan.entry - 1) : 0;
  const risks = (RISKS as readonly string[]).includes(riskPercent) ? [...RISKS] : [...RISKS, riskPercent].sort((a, b) => Number(a) - Number(b));
  const pick = (amount: string) => {
    setOwn(null);
    setDraft((old) => ({ ...old, amount }));
  };
  const typeOwn = (text: string) => {
    setOwn(text);
    const n = readNumber(text);
    setDraft((old) => ({ ...old, amount: n > 0 ? riskShare(n, balance) : "" }));
  };
  const ready = chosen && !problem && !passed && !busy;

  /** The one sentence that counts. On a low screen it stands beside the button, so it is always seen before placing. */
  const ends = (
    <>
      <p>
        {plan.risk !== null && plan.risk < 0 ? w.ifWrongPlus : w.ifWrong}
        <b className="num text-down-soft">{plan.risk === null ? "–" : usdt(Math.abs(plan.risk))}</b>
      </p>
      <p>
        {d.targets.length > 1 ? w.ifRightFew : w.ifRight}
        <b className="num text-up">{plan.reward === null ? "–" : usdt(plan.reward)}</b>
      </p>
    </>
  );
  return (
    <form
      className="paper-simple"
      data-step={step}
      onSubmit={(e) => {
        e.preventDefault();
        if (step < 3 && matchMedia("(max-width: 1023px)").matches) return onStep((step + 1) as SimpleStep);
        if (ready) onPlace();
      }}
    >
      <fieldset data-guide="side" className="paper-q paper-only-wide">
        <legend>
          <i className="num">1</i> {put(w.way, { coin })}
          <Term id="side" words={w} />
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {(["long", "short"] as const).map((s) => (
            <button key={s} type="button" disabled={market === null} aria-pressed={chosen && d.side === s} data-side={s} onClick={() => order.choose(s)} className="paper-side">
              <b>
                <Icon name={s === "long" ? "up" : "down"} /> {s === "long" ? w.up : w.down} <small>{s === "long" ? w.long : w.short}</small>
              </b>
              <span>{s === "long" ? w.upHint : w.downHint}</span>
            </button>
          ))}
        </div>
        {!chosen && <p className="mt-3 text-muted">{market === null ? w.problems["no-price"] : w.first}</p>}
      </fieldset>

      {chosen && (
        <>
          {d.type !== "market" && (
            <p className="paper-info">
              {put(w.waitsAt, { price: showPrice(Number(d.price)) })}{" "}
              <button type="button" className="link min-h-11" onClick={() => setDraft((old) => ({ ...old, type: "market", price: "" }))}>
                {w.nowInstead}
              </button>
            </p>
          )}
          <fieldset data-guide="stop" className="paper-q" data-q="1">
            <legend>
              <i className="num">2</i> {w.wrong}
              <Term id="stop" words={w} />
            </legend>
            <div className="paper-price" data-tone="down">
              <label className="flex min-w-0 flex-1 items-baseline gap-2">
                <span className="text-sm font-semibold">{w.stop}</span>
                <input inputMode="decimal" autoComplete="off" value={d.stop} onChange={(e) => setDraft((old) => ({ ...old, stop: e.target.value }))} className="num" />
              </label>
              <span className="num text-sm text-muted">{away > 0 && put(w.wrongAway, { share: share(away, 2).replace("+", "") })}</span>
            </div>
            <div role="group" aria-label={w.room} className="paper-seg mt-2">
              {(Object.keys(ROOM) as Room[]).map((r) => (
                <button key={r} type="button" aria-pressed={room === r} disabled={market === null} onClick={() => order.setRoom(r)}>
                  {w.rooms[r]}
                </button>
              ))}
            </div>
            <p className="paper-hint">{order.rough ? w.roomWait : room ? put(w.roomHint[room], { coin }) : w.wrongHint}</p>
          </fieldset>

          <fieldset data-guide="risk" className="paper-q" data-q="2">
            <legend>
              <i className="num">3</i> {w.lose}
              <Term id="risk" words={w} />
            </legend>
            <div role="group" aria-label={w.lose} className="paper-seg">
              {risks.map((r) => (
                <button key={r} type="button" aria-pressed={own === null && Number(d.amount) === Number(r)} onClick={() => pick(r)}>
                  <span className="num">{usdt((Number(balance) * Number(r)) / 100).replace(/\.00$/, "")}</span>
                  <small className="num">{r}%</small>
                </button>
              ))}
              <button type="button" aria-pressed={own !== null} onClick={() => setOwn(own ?? String(Number(((Number(balance) * Number(d.amount)) / 100).toFixed(2)) || ""))}>
                <span>{w.other}</span>
                <small>USDT</small>
              </button>
            </div>
            {own !== null && (
              <label className="paper-price mt-2">
                <span className="sr-only">{w.otherLabel}</span>
                <input autoFocus inputMode="decimal" autoComplete="off" value={own} onChange={(e) => typeOwn(e.target.value)} className="num min-w-0 flex-1" />
                <span className="text-sm text-muted">USDT</span>
              </label>
            )}
            <p className="paper-hint">{Number(d.amount) > 5 ? w.loseMuch : put(w.loseHint, { share: Number(Number(d.amount || 0).toFixed(2)) })}</p>
          </fieldset>

          <section data-guide="sum" className="paper-sums" data-q="3" aria-live="off">
            {passed ? (
              <p role="alert" className="grid gap-2 font-semibold">
                {w.stopPassed}
                <button type="button" className="btn btn-line" onClick={() => order.setRoom(room ?? "normal")}>
                  {w.setAgain}
                </button>
              </p>
            ) : (
              <>
                <div className="paper-ends">{ends}</div>
                {plan.risk !== null && plan.reward !== null && plan.reward > 0 && plan.risk > 0 && (
                  <div aria-hidden className="paper-odds" style={{ gridTemplateColumns: `${plan.risk}fr ${plan.reward}fr` }}>
                    <i />
                    <i />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Term id="target" words={w}>
                    <span className="font-semibold">{w.aim}</span>
                  </Term>
                  <div role="group" aria-label={w.aim} className="paper-seg flex-1">
                    {AIMS.map((n) => (
                      <button key={n} type="button" aria-pressed={aim === n} aria-label={put(w.aimOne, { n })} onClick={() => order.setAim(n)} className="num">
                        {n}x
                      </button>
                    ))}
                  </div>
                </div>
                {plan.capped && <p className="paper-info">{w.capped}</p>}
                <p className="paper-hint !mt-0">{w.aimMeans} {aim === null && `${w.aimOwn} `}
                  {w.feesIn}</p>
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
                  <p className="mt-2 text-sm text-muted">{w.moreChoice}</p>
                </details>
              </>
            )}
          </section>

          <div className="paper-place">
            <div className="paper-brief">{ends}</div>
            <p role="status" className="empty:hidden pb-2 font-semibold text-gold">
              {refusal ? problemText(w, refusal) : problem ? problemText(w, problem) : ""}
            </p>
            <div className="flex gap-2">
              <button type="button" className="paper-quiet" onClick={() => (step > 1 && matchMedia("(max-width: 1023px)").matches ? onStep((step - 1) as SimpleStep) : order.clear())}>
                <span className="paper-only-wide">{w.cancelPlan}</span>
                <span className="paper-only-phone">{step > 1 ? w.back : w.cancelPlan}</span>
              </button>
              <button type="submit" data-last={step === 3 || undefined} disabled={!ready && step === 3} data-side={step === 3 ? d.side : undefined} className="paper-go paper-only-phone">
                {step < 3 ? w.next : opening ? w.opening : busy ? w.sending : w.placeSimple}
              </button>
              <button type="submit" disabled={!ready} data-last data-side={d.side} className="paper-go paper-only-wide">
                {opening ? w.opening : busy ? w.sending : w.placeSimple}
              </button>
            </div>
          </div>
        </>
      )}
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
