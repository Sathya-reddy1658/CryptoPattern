"use client";

import { type Dispatch, type SetStateAction } from "react";
import type { PaperOrderType, SignalDirection } from "@/lib/contracts";
import { MAX_LEVERAGE } from "@/lib/paper/rules";
import { priceText, SHARES, suggest, type Draft, type Plan, type Sizing } from "@/lib/paper/plan";
import { coinOf, share, showPrice, signed, usdt } from "./format";
import { problemText, put, type PaperWords } from "./words";

interface Props {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  plan: Plan;
  market: number | null;
  swing: () => number;
  riskPercent: string;
  busy: boolean;
  /** From the server or the engine, after a tap. */
  refusal: string | null;
  stale: boolean;
  onPlace: () => void;
  words: PaperWords;
}

const SIDES: SignalDirection[] = ["long", "short"];
const TYPES: PaperOrderType[] = ["market", "limit", "stop"];
const SIZINGS: Sizing[] = ["risk", "usdt", "percent"];
const QUICK: Record<Sizing, string[]> = { usdt: ["100", "500", "1000"], percent: ["10", "25", "50", "100"], risk: ["0.5", "1", "2"] };

export function Ticket({ draft: d, setDraft, plan, market, swing, riskPercent, busy, refusal, stale, onPlace, words: w }: Props) {
  const edit = (next: Partial<Draft>) => setDraft((old) => ({ ...old, ...next }));
  const add = (kind: "stop" | "target") => {
    if (market === null) return;
    const price = suggest(d, kind, market, swing());
    edit(kind === "stop" ? { stop: price } : { targets: [...d.targets, price] });
  };
  /** Turning the trade round puts stop and targets on the other side, at the same distance. */
  const turn = (side: SignalDirection) => {
    if (side === d.side) return;
    const from = d.type === "market" ? market : Number(d.price);
    const flip = (price: string) => (from && Number(price) > 0 && 2 * from - Number(price) > 0 ? String(Number((2 * from - Number(price)).toPrecision(8))) : "");
    edit({ side, stop: d.stop && flip(d.stop), targets: d.targets.map(flip).filter(Boolean), signalId: null });
  };
  /** A new kind of order starts at another price. Stop and targets move along, at the same distance. */
  const retype = (type: PaperOrderType) => {
    if (type === d.type) return;
    const price = type === "market" || market === null ? "" : first(type, d.side, market, swing());
    const from = d.type === "market" ? market : Number(d.price);
    const to = type === "market" ? market : Number(price);
    const shift = (text: string) => (from && to && Number(text) > 0 && Number(text) + to - from > 0 ? priceText(Number(text) + to - from) : text);
    edit({ type, price, stop: shift(d.stop), targets: d.targets.map(shift) });
  };
  const riskOnly = () => edit({ sizing: "risk", amount: riskPercent, stop: d.stop || (market === null ? "" : suggest(d, "stop", market, swing())) });
  const problem = plan.problem ?? (stale ? "no-price" : null);
  const move = 1 / d.leverage - 0.005;

  return (
    <form
      className="grid gap-4 px-4 pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!problem && !busy) onPlace();
      }}
    >
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={`${w.long} / ${w.short}`}>
        {SIDES.map((s) => (
          <button key={s} type="button" aria-pressed={d.side === s} data-side={s} onClick={() => turn(s)} className="paper-side">
            <b className="text-xl leading-none">{s === "long" ? `▲ ${w.long}` : `▼ ${w.short}`}</b>
            <span className="text-sm leading-tight">{s === "long" ? w.longHint : w.shortHint}</span>
          </button>
        ))}
      </div>

      <div>
        <div role="group" aria-label={w.type} className="grid grid-cols-3">
          {TYPES.map((t) => (
            <button key={t} type="button" aria-pressed={d.type === t} disabled={market === null && t !== "market"} onClick={() => retype(t)} className="chip whitespace-nowrap px-1">
              {w.types[t]}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-muted">{w.typeHint[d.type]}</p>
        {d.type !== "market" && <Box label={w.price} value={d.price} onChange={(price) => edit({ price })} unit="USDT" />}
      </div>

      <div>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="paper-amount" className="font-bold">
            {w.amount}
          </label>
          <button type="button" onClick={riskOnly} disabled={market === null} className="paper-risk">
            {put(w.riskOnly, { n: riskPercent })}
          </button>
        </div>
        <div className="mt-1.5 grid grid-cols-[1fr_auto]">
          <input id="paper-amount" inputMode="decimal" autoComplete="off" value={d.amount} onChange={(e) => edit({ amount: e.target.value })} aria-describedby="paper-amount-hint" className="field min-w-0" />
          <select aria-label={w.sizing} value={d.sizing} onChange={(e) => edit({ sizing: e.target.value as Sizing, amount: QUICK[e.target.value as Sizing][1] })} className="field w-auto">
            {SIZINGS.map((s) => (
              <option key={s} value={s}>
                {w.sizings[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 flex gap-2">
          {QUICK[d.sizing].map((n) => (
            <button key={n} type="button" aria-pressed={d.amount === n} onClick={() => edit({ amount: n })} className="chip min-w-0 flex-1 px-1">
              {n}
              {d.sizing !== "usdt" && "%"}
            </button>
          ))}
        </div>
        <p id="paper-amount-hint" className="mt-1.5 text-muted">
          {w.sizingHint[d.sizing]}
        </p>
      </div>

      <div>
        <label htmlFor="paper-leverage" className="flex justify-between font-bold">
          {w.leverage} <span className="num text-gold">{d.leverage}x</span>
        </label>
        <input id="paper-leverage" type="range" min={1} max={MAX_LEVERAGE} value={d.leverage} onChange={(e) => edit({ leverage: Number(e.target.value) })} className="slider w-full" />
        <p className="text-muted">{d.leverage === 1 && d.side === "long" ? w.leverageOne : put(w.leverageHint, { n: d.leverage, move: share(move, 1).slice(1) })}</p>
      </div>

      <div className="grid gap-2">
        {d.stop === "" ? (
          <button type="button" onClick={() => add("stop")} disabled={market === null} className="paper-add" data-tone="down">
            + {w.addStop}
          </button>
        ) : (
          <Box label={w.stop} value={d.stop} onChange={(stop) => edit({ stop })} unit="USDT" tone="down" onRemove={() => edit({ stop: "" })} remove={put(w.remove, { what: w.stop })} />
        )}
        {d.targets.map((t, i) => (
          <Box
            key={i}
            label={put(w.target, { n: i + 1 })}
            note={put(w.part, { n: SHARES[d.targets.length][i] })}
            value={t}
            onChange={(price) => edit({ targets: d.targets.map((x, n) => (n === i ? price : x)) })}
            unit="USDT"
            tone="up"
            onRemove={() => edit({ targets: d.targets.filter((_, n) => n !== i) })}
            remove={put(w.remove, { what: put(w.target, { n: i + 1 }) })}
          />
        ))}
        {d.targets.length < 3 && (
          <button type="button" onClick={() => add("target")} disabled={market === null} className="paper-add" data-tone="up">
            + {w.addTarget}
          </button>
        )}
        {(d.stop !== "" || d.targets.length > 0) && <p className="text-muted">{w.dragHint}</p>}
        {d.stop !== "" && d.targets.length > 1 && (
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={d.trail} onChange={(e) => edit({ trail: e.target.checked })} className="size-5 shrink-0 accent-[var(--gold)]" />
            {w.trail}
          </label>
        )}
      </div>

      <dl className="paper-sum num">
        <Row name={w.size} value={`${usdt(plan.value)} USDT`} />
        <Row name={w.setAside} value={`${usdt(plan.margin)} USDT`} />
        <Row name={w.liquidation} value={plan.liquidation === null ? w.none : showPrice(plan.liquidation)} />
        <Row name={w.fee} value={`${usdt(plan.entryFee)} USDT`} />
        {plan.risk !== null && <Row name={w.risk} value={`${signed(-plan.risk)} (${share(-(plan.riskShare ?? 0), 2)})`} tone="text-down-soft" />}
        {plan.reward !== null && <Row name={w.reward} value={signed(plan.reward)} tone={plan.reward > 0 ? "text-up" : "text-down-soft"} />}
        {plan.ratio !== null && plan.ratio > 0 && <Row name={w.ratio} value={plan.ratio.toFixed(1)} />}
      </dl>
      {plan.risk === null && plan.value > 0 && <p className="paper-note">{put(w.noStop, { n: usdt(plan.margin) })}</p>}
      {plan.capped && <p className="paper-note">{w.capped}</p>}

      <div className="paper-place">
        <p role="status" className="empty:hidden pb-2 font-semibold text-gold">
          {refusal ? problemText(w, refusal) : problem ? problemText(w, problem) : ""}
        </p>
        <button type="submit" disabled={!!problem || busy} data-side={d.side} className="paper-go">
          {busy ? w.sending : put(w.place[d.type], { side: d.side === "long" ? w.long : w.short, coin: coinOf(d.symbol) })}
        </button>
      </div>
    </form>
  );
}

/** A limit starts a little better than now, a stop order a little beyond. */
function first(type: PaperOrderType, side: SignalDirection, market: number, swing: number) {
  const away = Math.min(Math.max(swing, market * 0.003), market * 0.05) * ((type === "limit") === (side === "long") ? -1 : 1);
  return priceText(market + away);
}

function Row({ name, value, tone = "" }: { name: string; value: string; tone?: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  );
}

function Box({ label, note, value, onChange, unit, tone, onRemove, remove }: { label: string; note?: string; value: string; onChange: (v: string) => void; unit: string; tone?: "up" | "down"; onRemove?: () => void; remove?: string }) {
  return (
    <div className="paper-box" data-tone={tone}>
      <label className="grid min-w-0 flex-1">
        <span className="flex justify-between gap-2 text-sm font-bold">
          {label} {note && <span className="font-semibold text-muted">{note}</span>}
        </span>
        <span className="flex items-baseline gap-2">
          <input inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} className="num min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none" />
          <span className="text-sm text-muted">{unit}</span>
        </span>
      </label>
      {onRemove && (
        <button type="button" aria-label={remove} onClick={onRemove} className="size-11 shrink-0 text-2xl leading-none">
          ×
        </button>
      )}
    </div>
  );
}
