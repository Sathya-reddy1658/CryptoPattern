"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { readAccount } from "@/lib/ui/api";
import type { toolsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { CESS_RATE, MAINTENANCE, readNumber, TAX_RATE, wipeOutPrice, type Side } from "@/lib/ui/money";
import { priceText } from "@/lib/ui/signals";
import { accountStore } from "@/lib/ui/store";
import { NumberField } from "./field";

type Items = (typeof toolsCopy)["en"]["items"];
export interface Fall {
  move: number;
  share: number;
}

const own = {
  en: { account: "Trading account (₹)", learn: "The lesson behind it", bad: "Write a number, like 50,000", same: "Entry and stop can't be the same price.", saved: "Filled in from your saved risk settings.", long: "Long", short: "Short", loss: "Loss if the stop hits", ofAccount: "{p} of your account", gross: "Price move", fees: "Fees", result: "Result", away: "{p} away from your entry", none: "With 1x there's no forced exit on a long.", rise: "Bitcoin's price rose or fell", taxed: "Taxed gains", ignored: "Losses the tax ignores", cess: "tax and cess", due: "Left to pay after TDS", back: "TDS is more than the tax by", futures: "Futures tax is disputed, so this covers spot only.", stop: "Stop", entry: "Entry", wall: "Forced exit" },
  hinglish: { account: "Trading account (₹)", learn: "Iske peeche ka lesson", bad: "Number likho, jaise 50,000", same: "Entry aur stop ek hi price nahi ho sakte.", saved: "Aapki saved risk settings se bhara hai.", long: "Long", short: "Short", loss: "Stop laga to loss", ofAccount: "account ka {p}", gross: "Price ka farak", fees: "Fees", result: "Result", away: "entry se {p} door", none: "1x par long mein forced exit nahi hota.", rise: "Bitcoin ka price", taxed: "Jis kamai par tax", ignored: "Loss jise tax nahi dekhta", cess: "tax aur cess", due: "TDS ke baad baaki", back: "TDS tax se itna zyada", futures: "Futures ke tax par vivaad hai, isliye yahan sirf spot hai.", stop: "Stop", entry: "Entry", wall: "Forced exit" },
};
type Own = (typeof own)["en"];

/** Clamped so a wild number can never push a drawing out of its box. */
const pin = (v: number, a = 3, b = 97) => Math.min(b, Math.max(a, v));

function Frame({ id, name, line, learn, locale, form, picture, flip }: { id: string; name: string; line: string; learn: string; locale: Locale; form: ReactNode; picture: ReactNode; flip?: boolean }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-rule py-14 md:py-20">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2 lg:items-center">
        <div className={flip ? "lg:order-2" : ""}>
          <h2>{name}</h2>
          <p className="lead mt-3">{line}</p>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">{form}</div>
          <Link href={href(locale, learn)} className="link mt-5 inline-flex min-h-11 items-center">
            {own[locale].learn}
          </Link>
        </div>
        <div className="min-w-0" aria-live="polite">
          {picture}
        </div>
      </div>
    </section>
  );
}

function SidePick({ side, onPick, label, t }: { side: Side; onPick: (s: Side) => void; label: string; t: Own }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2.5 flex gap-2">
        {(["long", "short"] as const).map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={side === s} onClick={() => onPick(s)}>
            {t[s]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Big({ name, value, tone = "" }: { name: string; value: string; tone?: string }) {
  return (
    <p>
      <span className="text-lg text-muted">{name}</span>
      <span className={`display num block text-5xl md:text-6xl ${tone}`}>{value}</span>
    </p>
  );
}

/** Horizontal price lines in a box. Prices nearer the top are higher. */
function Lines({ rows, band }: { rows: { price: number; label: string; tone: string }[]; band?: { a: number; b: number; tone: string } }) {
  const prices = rows.map((r) => r.price);
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const y = (p: number) => (high === low ? 50 : 84 - ((p - low) / (high - low)) * 68);
  return (
    <div className="num relative h-56 bg-white/[0.04] md:h-64">
      {band && <span aria-hidden className={`absolute inset-x-0 transition-all duration-300 ${band.tone}`} style={{ top: `${Math.min(y(band.a), y(band.b))}%`, height: `${Math.abs(y(band.a) - y(band.b))}%` }} />}
      {rows.map((r) => (
        <p key={r.label} className={`absolute inset-x-0 border-t-2 px-3 font-semibold transition-all duration-300 ${r.tone}`} style={{ top: `${y(r.price)}%` }}>
          {r.label} {priceText(Number(r.price.toPrecision(7)))}
        </p>
      ))}
    </div>
  );
}

export function Calculators({ items, locale, falls }: { items: Items; locale: Locale; falls: Fall[] }) {
  const t = own[locale];
  const { pro } = accountStore.use();
  const [size, setSize] = useState({ loss: "500", entry: "60,000", stop: "58,800", fees: "0.2", account: "50,000" });
  const [profit, setProfit] = useState({ amount: "22,700", entry: "60,000", exit: "61,200", fees: "0.2", side: "long" as Side });
  const [liq, setLiq] = useState({ entry: "60,000", leverage: 10, side: "long" as Side, maintenance: String(MAINTENANCE * 100) });
  const [tax, setTax] = useState({ gains: "1,00,000", losses: "60,000", tds: "4,000" });
  const [filled, setFilled] = useState(false);
  const touched = useRef(false);

  // "Work out my size" on a signal brings its own entry and stop.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const [entry, stop] = [q.get("entry"), q.get("stop")];
    if (!entry || !stop || !(readNumber(entry) > 0) || !(readNumber(stop) > 0)) return;
    const go = setTimeout(() => setSize((s) => ({ ...s, entry: priceText(entry), stop: priceText(stop) })), 0);
    return () => clearTimeout(go);
  }, []);

  // Saved risk settings, for PRO. They never replace what someone has already typed.
  useEffect(() => {
    if (!pro) return;
    let gone = false;
    readAccount.risk().then(
      ({ settings }) => {
        if (gone || !settings || touched.current) return;
        const fees = String(Math.round(settings.feesRate * 1e5) / 1e3);
        setSize((s) => ({ ...s, account: settings.accountSize.toLocaleString("en-IN"), loss: Math.round(settings.accountSize * settings.riskPerTrade).toLocaleString("en-IN"), fees }));
        setProfit((s) => ({ ...s, fees }));
        setLiq((s) => ({ ...s, leverage: Math.min(100, Math.max(1, settings.leverage)) }));
        setFilled(true);
      },
      () => undefined,
    );
    return () => {
      gone = true;
    };
  }, [pro]);

  const field = (label: string, value: string, change: (v: string) => void) => (
    <NumberField
      label={label}
      value={value}
      onChange={(v) => {
        touched.current = true;
        change(v);
      }}
      invalid={t.bad}
    />
  );

  // Size: the loss you accept, divided by the distance to the stop plus fees.
  const [entry, stop] = [readNumber(size.entry), readNumber(size.stop)];
  const distance = Math.abs(entry - stop) / entry;
  const amount = entry > 0 && stop > 0 && distance > 0 ? readNumber(size.loss) / (distance + (readNumber(size.fees) || 0) / 100) : NaN;
  const account = readNumber(size.account);
  const tooBig = amount > account;

  const p = { amount: readNumber(profit.amount), entry: readNumber(profit.entry), exit: readNumber(profit.exit), fees: readNumber(profit.fees) / 100 || 0 };
  const gross = p.amount * (p.exit / p.entry - 1) * (profit.side === "long" ? 1 : -1);
  const cost = p.amount * p.fees;
  const net = gross - cost;
  const scale = Math.max(Math.abs(gross), cost, Math.abs(net), 1);

  const start = readNumber(liq.entry);
  const keep = readNumber(liq.maintenance) / 100;
  // The shared formula uses the usual 0.5%. Another rate only moves the line by the difference.
  const base = start > 0 ? wipeOutPrice(start, liq.leverage, liq.side) : null;
  const wall = base === null ? null : base + start * ((Number.isNaN(keep) ? MAINTENANCE : keep) - MAINTENANCE) * (liq.side === "long" ? 1 : -1);
  const gap = wall === null ? null : Math.abs(wall / start - 1);
  const near = gap === null ? undefined : [...falls].sort((a, b) => a.move - b.move).find((f) => f.move >= gap - 0.0051);

  const gains = Math.max(0, readNumber(tax.gains) || 0);
  const losses = Math.max(0, readNumber(tax.losses) || 0);
  const due = gains * TAX_RATE * (1 + CESS_RATE);
  const left = due - (readNumber(tax.tds) || 0);
  const biggest = Math.max(gains, losses, due, 1);

  return (
    <>
      <Frame
        id="position-size"
        locale={locale}
        {...items.positionSize}
        form={
          <>
            {field(items.positionSize.inputs.loss, size.loss, (loss) => setSize({ ...size, loss }))}
            {field(t.account, size.account, (account) => setSize({ ...size, account }))}
            {field(items.positionSize.inputs.entry, size.entry, (entry) => setSize({ ...size, entry }))}
            {field(items.positionSize.inputs.stop, size.stop, (stop) => setSize({ ...size, stop }))}
            {field(items.positionSize.inputs.fees, size.fees, (fees) => setSize({ ...size, fees }))}
            {filled && <p className="self-end text-base text-muted">{t.saved}</p>}
          </>
        }
        picture={
          Number.isFinite(amount) ? (
            <>
              <Big name={items.positionSize.output} value={rupees(amount)} tone={tooBig ? "text-gold" : ""} />
              <div className="mt-6">
                <Lines
                  band={{ a: entry, b: stop, tone: "bg-down/25" }}
                  rows={[
                    { price: entry, label: t.entry, tone: "border-gold text-gold" },
                    { price: stop, label: t.stop, tone: "border-down text-[var(--down-text)]" },
                  ]}
                />
              </div>
              <p className="num mt-4">
                {t.loss}: <strong>{rupees(readNumber(size.loss))}</strong>
                {account > 0 && <span className="text-muted">, {fill(t.ofAccount, { p: percent(readNumber(size.loss) / account, 1) })}</span>}
              </p>
              {tooBig && <p className="mt-2 font-semibold text-gold">{items.positionSize.warning}</p>}
            </>
          ) : (
            <p className="lead">{distance === 0 ? t.same : t.bad}</p>
          )
        }
      />
      <Frame
        id="profit-loss"
        flip
        locale={locale}
        {...items.profitLoss}
        form={
          <>
            <SidePick side={profit.side} onPick={(side) => setProfit({ ...profit, side })} label={items.profitLoss.inputs.side} t={t} />
            {field(items.profitLoss.inputs.amount, profit.amount, (amount) => setProfit({ ...profit, amount }))}
            {field(items.profitLoss.inputs.entry, profit.entry, (entry) => setProfit({ ...profit, entry }))}
            {field(items.profitLoss.inputs.exit, profit.exit, (exit) => setProfit({ ...profit, exit }))}
            {field(items.profitLoss.inputs.fees, profit.fees, (fees) => setProfit({ ...profit, fees }))}
          </>
        }
        picture={
          Number.isFinite(net) ? (
            <>
              <Big name={items.profitLoss.output} value={`${net > 0 ? "+" : ""}${rupees(net)}`} tone={net < 0 ? "text-[var(--down-text)]" : "text-up"} />
              <div className="num mt-6 grid h-64 grid-cols-3 gap-3">
                {(
                  [
                    [t.gross, gross],
                    [t.fees, -cost],
                    [t.result, net],
                  ] as const
                ).map(([name, v]) => (
                  <div key={name} className="relative bg-white/[0.04]">
                    <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/50" />
                    <span aria-hidden className={`absolute inset-x-[18%] transition-[height] duration-300 ${v >= 0 ? "bottom-1/2 bg-up" : "top-1/2 bg-down"}`} style={{ height: `${pin((Math.abs(v) / scale) * 34, 0.5, 34)}%` }} />
                    <span className={`absolute inset-x-1 text-center text-base font-semibold ${v >= 0 ? "bottom-2" : "top-2"}`}>
                      {name}
                      <span className="block">{rupees(v)}</span>
                    </span>
                  </div>
                ))}
              </div>
              {gross > 0 && net <= 0 && <p className="mt-4 font-semibold text-gold">{items.profitLoss.warning}</p>}
            </>
          ) : (
            <p className="lead">{t.bad}</p>
          )
        }
      />
      <Frame
        id="liquidation"
        locale={locale}
        {...items.liquidation}
        form={
          <>
            <label className="font-semibold sm:col-span-2">
              <span className="flex items-baseline justify-between">
                {items.liquidation.inputs.leverage} <span className="display num text-4xl text-gold">{liq.leverage}x</span>
              </span>
              <input
                type="range"
                min={1}
                max={100}
                value={liq.leverage}
                className="slider w-full"
                onChange={(e) => {
                  touched.current = true;
                  setLiq({ ...liq, leverage: Number(e.target.value) });
                }}
              />
            </label>
            <SidePick side={liq.side} onPick={(side) => setLiq({ ...liq, side })} label={items.liquidation.inputs.side} t={t} />
            {field(items.liquidation.inputs.entry, liq.entry, (entry) => setLiq({ ...liq, entry }))}
            {field(items.liquidation.inputs.maintenance, liq.maintenance, (maintenance) => setLiq({ ...liq, maintenance }))}
          </>
        }
        picture={
          !(start > 0) ? (
            <p className="lead">{t.bad}</p>
          ) : wall === null || gap === null || wall <= 0 ? (
            <p className="lead">{t.none}</p>
          ) : (
            <>
              <Big name={items.liquidation.output} value={priceText(Math.round(wall))} tone="text-[var(--down-text)]" />
              {/* The wall closes in on the entry as the leverage goes up. */}
              <div className="num relative mt-6 h-64 overflow-hidden bg-white/[0.04]">
                <p className={`absolute inset-x-0 border-t-2 border-gold px-3 font-semibold text-gold ${liq.side === "long" ? "top-[16%] -translate-y-full border-b-2 border-t-0" : "bottom-[16%] translate-y-full"}`}>
                  {t.entry} {priceText(start)}
                </p>
                <div className={`absolute inset-x-0 bg-down/35 transition-all duration-150 ${liq.side === "long" ? "bottom-0 border-t-4" : "top-0 border-b-4"} border-down`} style={{ height: `${pin(84 - Math.min(1, gap / 0.6) * 72, 10, 84)}%` }} />
                <p className={`absolute inset-x-0 px-3 font-semibold ${liq.side === "long" ? "bottom-3" : "top-3"}`}>
                  {t.wall}: {fill(t.away, { p: percent(gap, 1) })}
                </p>
              </div>
              {near && liq.side === "long" && <p className="mt-4">{fill(items.liquidation.warning, { share: percent(near.share, near.share < 0.01 ? 1 : 0) })}</p>}
            </>
          )
        }
      />
      <Frame
        id="tax"
        flip
        locale={locale}
        {...items.tax}
        form={
          <>
            {field(items.tax.inputs.gains, tax.gains, (gains) => setTax({ ...tax, gains }))}
            {field(items.tax.inputs.losses, tax.losses, (losses) => setTax({ ...tax, losses }))}
            {field(items.tax.inputs.tds, tax.tds, (tds) => setTax({ ...tax, tds }))}
          </>
        }
        picture={
          <>
            <Big name={items.tax.output} value={rupees(due)} />
            <ul className="num mt-6 grid gap-4">
              {(
                [
                  [t.taxed, gains, "bg-up"],
                  [t.ignored, losses, "bg-[repeating-linear-gradient(135deg,var(--down)_0_6px,transparent_6px_12px)]"],
                  [`31.2% ${t.cess}`, due, "bg-gold"],
                ] as const
              ).map(([name, v, look]) => (
                <li key={name}>
                  <span className="flex justify-between gap-4">
                    {name} <strong>{rupees(v)}</strong>
                  </span>
                  <span aria-hidden className={`mt-1.5 block h-7 transition-[width] duration-300 ${look}`} style={{ width: `${pin((v / biggest) * 100, 0.5, 100)}%` }} />
                </li>
              ))}
            </ul>
            <p className="num mt-5 text-lg">
              {left >= 0 ? t.due : t.back}: <strong>{rupees(Math.abs(left))}</strong>
            </p>
            <p className="mt-3 text-base text-muted">
              {items.tax.warning} {t.futures}
            </p>
          </>
        }
      />
    </>
  );
}
