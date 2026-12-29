"use client";

import type { PaperOrderType, SignalDirection } from "@/lib/contracts";
import { MAX_LEVERAGE } from "@/lib/paper/rules";
import { priceText, SHARES, suggest, type Draft, type Sizing } from "@/lib/paper/plan";
import { coinOf, share, showPrice, signed, usdt } from "./format";
import { Icon, Term } from "./parts";
import { Row, type PanelProps } from "./simple";
import { problemText, put } from "./words";

const SIDES: SignalDirection[] = ["long", "short"];
const TYPES: PaperOrderType[] = ["market", "limit", "stop"];
const SIZINGS: Sizing[] = ["risk", "usdt", "percent"];
const QUICK: Record<Sizing, string[]> = { usdt: ["100", "500", "1000"], percent: ["10", "25", "50", "100"], risk: ["0.5", "1", "2"] };

/** Every control of an order, for people who know what they want. */
export function Ticket({ order, market, swing, riskPercent, busy, opening, refusal, stale, onPlace, words: w }: PanelProps) {
  const { draft: d, setDraft, plan } = order;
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
  const problem = plan.problem ?? (stale ? "no-price" : null);
  const move = 1 / d.leverage - 0.005;
  // The only thing missing is a stop, so the button sets one instead of standing there grey.
  const needsStop = plan.problem === "risk-needs-stop" && market !== null && !stale;
  const quick = d.sizing === "risk" && !QUICK.risk.includes(riskPercent) ? [...QUICK.risk, riskPercent].sort((a, b) => Number(a) - Number(b)) : QUICK[d.sizing];

  return (
    <form
      className="paper-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (needsStop) add("stop");
        else if (!problem && !busy) onPlace();
      }}
    >
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={`${w.long} / ${w.short}`}>
        {SIDES.map((s) => (
          <button key={s} type="button" aria-pressed={d.side === s} data-side={s} onClick={() => turn(s)} className="paper-side" data-slim title={s === "long" ? w.longHint : w.shortHint}>
            <b>
              <Icon name={s === "long" ? "up" : "down"} /> {s === "long" ? w.long : w.short}
            </b>
          </button>
        ))}
        <p className="paper-hint col-span-2 !mt-0">{d.side === "long" ? w.longHint : w.shortHint}.</p>
      </div>

      <div className="grid gap-2">
        <Head term="type" name={w.type} words={w} />
        <div role="group" aria-label={w.type} className="paper-seg">
          {TYPES.map((t) => (
            <button key={t} type="button" aria-pressed={d.type === t} disabled={market === null && t !== "market"} onClick={() => retype(t)}>
              {w.types[t]}
            </button>
          ))}
        </div>
        {d.type === "market" ? <p className="paper-hint !mt-0">{w.typeHint.market}</p> : <Box label={w.price} value={d.price} onChange={(price) => edit({ price })} unit="USDT" hint={w.typeHint[d.type]} />}
      </div>

      <div className="grid gap-2">
        <Head term="risk" name={w.amount} words={w}>
          <span className="text-sm text-muted">{w.sizingHint[d.sizing]}</span>
        </Head>
        <div className="grid grid-cols-[1fr_auto]">
          <input id="paper-amount" aria-label={w.amount} inputMode="decimal" autoComplete="off" value={d.amount} onChange={(e) => edit({ amount: e.target.value })} className="paper-input num" />
          <select aria-label={w.sizing} value={d.sizing} onChange={(e) => edit({ sizing: e.target.value as Sizing, amount: e.target.value === "risk" ? riskPercent : QUICK[e.target.value as Sizing][1] })} className="paper-select">
            {SIZINGS.map((s) => (
              <option key={s} value={s}>
                {w.sizings[s]}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label={w.amount} className="paper-seg">
          {quick.map((n) => (
            <button key={n} type="button" aria-pressed={d.amount === n} onClick={() => edit({ amount: n })} className="num">
              {n}
              {d.sizing !== "usdt" && "%"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Head term="leverage" name={w.leverage} words={w}>
          <b className="num">{d.leverage}x</b>
        </Head>
        <input type="range" aria-label={w.leverage} aria-valuetext={`${d.leverage}x`} min={1} max={MAX_LEVERAGE} value={d.leverage} onChange={(e) => edit({ leverage: Number(e.target.value) })} className="slider w-full" />
        <p className="paper-hint !mt-0">{d.leverage === 1 && d.side === "long" ? w.leverageOne : put(w.leverageHint, { n: d.leverage, move: share(move, 1).slice(1) })}</p>
      </div>

      <div className="grid gap-2">
        {d.stop === "" ? (
          <button type="button" onClick={() => add("stop")} disabled={market === null} className="paper-add" data-tone="down">
            <Icon name="plus" className="size-4" /> {w.addStop}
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
            <Icon name="plus" className="size-4" /> {w.addTarget}
          </button>
        )}
        {d.stop !== "" && d.targets.length > 1 && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem] leading-snug">
            <input type="checkbox" checked={d.trail} onChange={(e) => edit({ trail: e.target.checked })} className="size-5 shrink-0 accent-[var(--gold)]" />
            {w.trail}
          </label>
        )}
        {(d.stop !== "" || d.targets.length > 0) && <p className="paper-hint !mt-0">{w.dragHint}</p>}
      </div>

      <dl className="paper-sum num">
        <Row name={w.size} value={`${usdt(plan.value)} USDT`} />
        <Row name={w.setAside} term="margin" value={`${usdt(plan.margin)} USDT`} words={w} />
        <Row name={w.liquidation} term="liquidation" value={plan.liquidation === null ? w.none : showPrice(plan.liquidation)} words={w} />
        <Row name={w.fee} value={`${usdt(plan.entryFee)} USDT`} />
      </dl>
      {plan.risk === null && plan.value > 0 && <p className="paper-info">{put(w.noStop, { n: usdt(plan.margin) })}</p>}
      {plan.capped && <p className="paper-info">{w.capped}</p>}

      <div className="paper-place">
        <dl className="paper-result num">
          <div>
            <dt>{w.risk}</dt>
            <dd className="text-down-soft">{plan.risk === null ? "–" : signed(-plan.risk)}</dd>
          </div>
          <div>
            <dt>{w.reward}</dt>
            <dd className={plan.reward !== null && plan.reward <= 0 ? "text-down-soft" : "text-up"}>{plan.reward === null ? "–" : signed(plan.reward)}</dd>
          </div>
          <div>
            <dt>{w.ratioShort}</dt>
            <dd>{plan.ratio !== null && plan.ratio > 0 ? `${plan.ratio.toFixed(1)}x` : "–"}</dd>
          </div>
        </dl>
        <p role="status" className="empty:hidden pb-2 font-semibold text-gold">
          {refusal ? problemText(w, refusal) : problem ? problemText(w, problem) : ""}
        </p>
        <button type="submit" disabled={needsStop ? false : !!problem || busy} data-side={needsStop ? undefined : d.side} data-last className="paper-go">
          {opening ? w.opening : busy ? w.sending : needsStop ? w.addStop : put(w.place[d.type], { side: d.side === "long" ? w.long : w.short, coin: coinOf(d.symbol) })}
        </button>
      </div>
    </form>
  );
}

const Head = ({ term, name, words: w, children }: { term: string; name: string; words: PanelProps["words"]; children?: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <Term id={term} words={w}>
      <b className="whitespace-nowrap">{name}</b>
    </Term>
    {children}
  </div>
);

/** A limit starts a little better than now, a stop order a little beyond. */
function first(type: PaperOrderType, side: SignalDirection, market: number, swing: number) {
  const away = Math.min(Math.max(swing, market * 0.003), market * 0.05) * ((type === "limit") === (side === "long") ? -1 : 1);
  return priceText(market + away);
}

function Box({ label, note, value, onChange, unit, tone, onRemove, remove, hint }: { label: string; note?: string; hint?: string; value: string; onChange: (v: string) => void; unit: string; tone?: "up" | "down"; onRemove?: () => void; remove?: string }) {
  return (
    <div className="paper-box" data-tone={tone} title={hint}>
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
        <button type="button" aria-label={remove} title={remove} onClick={onRemove} className="paper-tool">
          <Icon name="close" className="size-4" />
        </button>
      )}
    </div>
  );
}
