"use client";

import { useState, type InputHTMLAttributes } from "react";
import type { PaperOrderType, SignalDirection } from "@/lib/contracts";
import { SHARES, type Draft } from "@/lib/paper/plan";
import { MAX_LEVERAGE } from "@/lib/paper/rules";
import { riskShare, stopTooClose } from "@/lib/paper/simple";
import { readNumber } from "@/lib/ui/money";
import { coinOf, money, share, showPrice, usdt, whole } from "./format";
import { Lit } from "./guide";
import type { Order } from "./order";
import { Icon, Term } from "./parts";
import { problemText, put, type PaperWords } from "./words";

export interface PanelProps {
  order: Order;
  market: number | null;
  balance: string;
  available: string;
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

const SIDES: SignalDirection[] = ["long", "short"];
const PARTS = ["25", "50", "75", "100"];
const percent = (n: number) => share(Math.abs(n), Math.abs(n) < 0.1 ? 2 : 1).slice(1);

/**
 * The order ticket, in the order and with the words of a real exchange. Under every field stands what it does, in everyday
 * words. What few people need waits behind "More".
 */
export function Ticket({ order, market, balance, available, riskPercent, busy, opening, refusal, stale, onPlace, words: w }: PanelProps) {
  const { draft: d, setDraft, plan, chosen } = order;
  const edit = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
  const long = d.side === "long";
  const passed = chosen && d.type === "market" && stopTooClose(d, plan);
  const problem = !chosen ? null : passed ? "stop-passed" : (plan.problem ?? (stale ? "no-price" : null));
  const needsStop = plan.problem === "risk-needs-stop" && market !== null && !stale;
  const setTarget = (i: number, price: string) => edit({ targets: price === "" ? d.targets.filter((_, n) => n !== i) : d.targets.length > i ? d.targets.map((x, n) => (n === i ? price : x)) : [...d.targets, price] });
  const makes = (i: number) => ((plan.atTarget[i] ?? 0) * (SHARES[d.targets.length][i] ?? 0)) / 100;
  const targetLine = (i: number) => {
    if (!chosen || !plan.atTarget[i]) return w.says.target;
    const n = whole(Math.abs(makes(i)));
    if (makes(i) <= 0) return put(w.says.targetLoses, { n });
    const line = put(long ? w.says.targetLong : w.says.targetShort, { n });
    return d.targets.length > 1 ? `${line} ${put(w.part, { n: SHARES[d.targets.length][i] })}` : line;
  };

  /* The amount, or what may be lost. Whichever was written last stays, and the other one follows. */
  const byRisk = d.sizing === "risk";
  const amount = d.sizing === "usdt" ? d.amount : Number(plan.margin) > 0 ? money(plan.margin) : d.sizing === "percent" && readNumber(d.amount) > 0 ? money((Number(available) * readNumber(d.amount)) / 100) : "";
  const risked = byRisk && readNumber(d.amount) > 0 ? money((Number(balance) * readNumber(d.amount)) / 100) : "";
  const typeRisk = (text: string) => {
    const n = readNumber(text);
    edit(text.trim() === "" ? { sizing: "percent", amount: "25" } : { sizing: "risk", amount: n > 0 ? riskShare(n, balance) : "" });
  };
  const rate = plan.risk !== null && plan.value > 0 ? plan.risk / plan.value : null;
  const wished = (Number(balance) * readNumber(d.amount)) / 100;
  const sum = !byRisk || rate === null ? null : plan.capped ? put(w.capped, { need: money(Math.ceil(wished / rate / d.leverage)), n: whole(plan.risk!) }) : `${put(w.says.sum, { lose: money(wished), rate: percent(rate), value: money(plan.value) })}${d.leverage > 1 ? ` ÷ ${d.leverage}x` : ""}`;

  return (
    <form
      className="paper-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (needsStop) order.suggest("stop");
        else if (chosen && !problem && !busy) onPlace();
      }}
    >
      <Lit step="side" words={w}>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={`${w.buy} / ${w.sell}`}>
          {SIDES.map((s) => (
            <button key={s} type="button" aria-pressed={chosen && d.side === s} data-side={s} disabled={market === null} onClick={() => order.choose(s)} className="paper-side">
              <b>
                <Icon name={s === "long" ? "up" : "down"} /> {s === "long" ? w.buy : w.sell}
              </b>
            </button>
          ))}
        </div>
        <p className="paper-hint">{!chosen ? w.says.side : long ? w.longHint : w.shortHint}</p>
      </Lit>

      <Lit step="type" words={w}>
        <div role="group" aria-label={w.type} className="paper-seg">
          {(d.type === "stop" ? (["market", "limit", "stop"] as const) : (["market", "limit"] as const)).map((t: PaperOrderType) => (
            <button key={t} type="button" aria-pressed={d.type === t} onClick={() => order.retype(t)}>
              {w.types[t]}
            </button>
          ))}
        </div>
        {d.type !== "market" && chosen && <Price name={w.price} value={d.price} onType={(price) => edit({ price })} />}
        <p className="paper-hint">{w.typeHint[d.type]}</p>
      </Lit>

      <Lit step="amount" words={w}>
        <label className="paper-box">
          <b>{w.amount}</b>
          <Typed value={amount} onType={(text) => edit({ sizing: "usdt", amount: text })} aria-label={w.amount} />
          <small>USDT</small>
        </label>
        <div role="group" aria-label={w.parts} className="paper-seg">
          {PARTS.map((n) => (
            <button key={n} type="button" aria-pressed={d.sizing === "percent" && d.amount === n} onClick={() => edit({ sizing: "percent", amount: n })} className="num">
              {n}%
            </button>
          ))}
        </div>
        <p className="paper-hint">{d.leverage > 1 ? put(w.says.amountBorrowed, { n: d.leverage, value: money(plan.value) }) : w.says.amount}</p>
        <label className="paper-aid">
          <span>{w.canLose}</span>
          <Typed value={risked} onType={typeRisk} placeholder={put(w.example, { n: whole((Number(balance) * Number(riskPercent)) / 100) })} aria-label={`${w.canLose}, USDT`} />
          <small>USDT</small>
        </label>
        <p className="paper-hint num">
          {sum ?? (byRisk ? w.problems["risk-needs-stop"] : w.says.risk)}
          {byRisk && readNumber(d.amount) > 5 && ` ${w.loseMuch}`}
        </p>
      </Lit>

      <Lit step="stop" words={w}>
        <Price term="stop" name={w.stop} words={w} value={d.stop} off={!chosen} onType={(stop) => edit({ stop })} onAdd={() => order.suggest("stop")} add={w.addStop} />
        <p className="paper-hint">{!chosen || rate === null ? w.says.stop : put(long ? w.says.stopLong : w.says.stopShort, { n: whole(plan.risk!) })}</p>
      </Lit>

      <Lit step="target" words={w}>
        <Price term="target" name={d.targets.length > 1 ? put(w.target, { n: 1 }) : w.target1} words={w} value={d.targets[0] ?? ""} off={!chosen} onType={(price) => setTarget(0, price)} onAdd={() => order.suggest("target")} add={w.addTarget} />
        <p className="paper-hint">{targetLine(0)}</p>
      </Lit>

      <details className="paper-more paper-step" data-step="more">
        <summary>
          <b>{w.moreOrder}</b>
          <span className="num">{d.leverage > 1 && `${w.leverage} ${d.leverage}x`}</span>
          <Icon name="down" className="paper-fold size-4" />
        </summary>
        <div>
          <div className="flex items-center justify-between gap-3">
            <Term id="leverage" words={w}>
              <b>{w.leverage}</b>
            </Term>
            <b className="num">{d.leverage}x</b>
          </div>
          <input type="range" aria-label={w.leverage} aria-valuetext={`${d.leverage}x`} min={1} max={MAX_LEVERAGE} value={d.leverage} onChange={(e) => edit({ leverage: Number(e.target.value) })} className="slider w-full" />
          <p className="paper-hint">{d.leverage === 1 ? w.leverageOne : put(w.leverageHint, { n: d.leverage, move: percent(1 / d.leverage - 0.005) })}</p>
        </div>
        {d.type !== "stop" && (
          <div>
            <button type="button" className="paper-link" onClick={() => order.retype("stop")}>
              {w.useStopOrder}
            </button>
            <p className="paper-hint">{w.typeHint.stop}</p>
          </div>
        )}
        {chosen && d.targets.length > 0 && (
          <div>
            {d.targets.slice(1).map((t, i) => (
              <div key={i}>
                <Price name={put(w.target, { n: i + 2 })} words={w} value={t} onType={(price) => setTarget(i + 1, price)} />
                <p className="paper-hint">{targetLine(i + 1)}</p>
              </div>
            ))}
            {d.targets.length < 3 && (
              <button type="button" onClick={() => order.suggest("target")} disabled={market === null} className="paper-link">
                {w.anotherTarget}
              </button>
            )}
            {d.stop !== "" && d.targets.length > 1 && (
              <label className="flex min-h-11 cursor-pointer items-center gap-3 leading-snug">
                <input type="checkbox" checked={d.trail} onChange={(e) => edit({ trail: e.target.checked })} className="size-5 shrink-0 accent-[var(--gold)]" />
                {w.trail}
              </label>
            )}
          </div>
        )}
        {chosen && plan.value > 0 && (
          <dl className="paper-sum num">
            <div>
              <dt>
                <Term id="liquidation" words={w}>{w.liquidation}</Term>
              </dt>
              <dd>{plan.liquidation === null ? w.none : showPrice(plan.liquidation)}</dd>
            </div>
            <div>
              <dt>{w.fee}</dt>
              <dd>{usdt(plan.entryFee)} USDT</dd>
            </div>
          </dl>
        )}
      </details>

      <Lit step="place" className="paper-place" words={w}>
        <p role="status" className="empty:hidden font-semibold text-gold">
          {refusal ? problemText(w, refusal) : problem ? problemText(w, problem) : ""}
        </p>
        {chosen && !problem && <Outcome plan={plan} words={w} />}
        <button type="submit" data-place disabled={needsStop ? false : !chosen || !!problem || busy} className="paper-go">
          {!chosen ? w.chooseFirst : opening ? w.opening : busy ? w.sending : needsStop ? w.addStop : put(w.place, { side: long ? w.buy : w.sell, coin: coinOf(d.symbol) })}
        </button>
      </Lit>
    </form>
  );
}

/** Both ends of the trade in one sentence, before it is placed. */
function Outcome({ plan, words: w }: { plan: Order["plan"]; words: PaperWords }) {
  const figure = (text: string, n: number, tone: string) => {
    const [before, after] = text.split("{n}");
    return (
      <>
        {before}
        <b className={`num ${tone}`}>{usdt(Math.abs(n))}</b>
        {after}
      </>
    );
  };
  return (
    <p className="paper-outcome">
      {plan.reward === null ? w.outcome.open : figure(plan.reward > 0 ? w.outcome.right : w.outcome.rightLoses, plan.reward, plan.reward > 0 ? "text-up" : "text-down-soft")}{" "}
      {plan.risk === null ? figure(w.outcome.bare, Number(plan.margin), "text-down-soft") : figure(w.outcome.wrong, plan.risk, "text-down-soft")} {w.outcome.fees}
    </p>
  );
}

/** The same number, however it is written. Two texts that are no number count as the same. */
const same = (a: string, b: string) => Object.is(readNumber(a), readNumber(b)) || Math.abs(readNumber(a) - readNumber(b)) < 0.006;

/** What someone types stays as they write it, until the number is changed somewhere else: on the chart, or by another field. */
function Typed({ value, onType, ...rest }: { value: string; onType: (text: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onBlur">) {
  const [own, setOwn] = useState<string | null>(null);
  return (
    <input
      {...rest}
      inputMode="decimal"
      autoComplete="off"
      value={own !== null && same(own, value) ? own : value}
      onChange={(e) => {
        setOwn(e.target.value);
        onType(e.target.value);
      }}
      onBlur={() => setOwn(null)}
      className="num"
    />
  );
}

/** 47,420.81, with every decimal that was given. */
const grouped = (text: string) => (readNumber(text) > 0 ? readNumber(text).toLocaleString("en-US", { maximumFractionDigits: 8 }) : text);

/** A price with its name. Empty, it offers a sensible first place. Filled, it can be taken away. */
function Price({ name, term, value, off = false, onType, onAdd, add, words: w }: { name: string; term?: string; value: string; off?: boolean; onType: (text: string) => void; onAdd?: () => void; add?: string; words?: PaperWords }) {
  return (
    <div className="paper-box" data-off={off || undefined}>
      {term && w ? (
        <Term id={term} words={w}>
          <b>{name}</b>
        </Term>
      ) : (
        <b>{name}</b>
      )}
      <Typed value={grouped(value)} onType={onType} disabled={off} aria-label={name} />
      {value === "" && onAdd ? (
        <button type="button" disabled={off} onClick={onAdd} aria-label={add} className="paper-link">
          {!off && add}
        </button>
      ) : w ? (
        <button type="button" aria-label={put(w.remove, { what: name })} title={put(w.remove, { what: name })} onClick={() => onType("")} className="paper-tool">
          <Icon name="close" className="size-4" />
        </button>
      ) : (
        <small>USDT</small>
      )}
    </div>
  );
}
