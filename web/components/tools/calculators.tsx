"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { readAccount } from "@/lib/ui/api";
import type { toolsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { CESS_RATE, MAINTENANCE, readNumber, TAX_RATE, wipeOutPrice, type Side } from "@/lib/ui/money";
import { priceText } from "@/lib/ui/signals";
import { accountStore } from "@/lib/ui/store";
import { BigTitle } from "@/components/home/lower/big-title";
import { NumberField } from "./field";
import { ProfitLine, neat, TaxSteps, StopChart, Tank } from "./instruments";
import { Wall } from "./wall";

type Items = (typeof toolsCopy)["en"]["items"];
export interface Fall {
  move: number;
  share: number;
}

const own = {
  en: {
    account: "Trading account (₹)",
    learn: "The lesson behind it",
    bad: "Write a number, like 50,000",
    same: "Entry and stop can't be the same price.",
    saved: "Filled in from your saved risk settings.",
    long: "Long",
    short: "Short",
    loss: "Loss if the stop hits",
    ofAccount: "{p} of your account",
    before: "Before fees",
    after: "After fees",
    remains: "Left for you",
    fees: "Fees",
    none: "With 1x there's no forced exit on a long.",
    taxed: "Taxed gains",
    ignored: "Losses the tax ignores",
    cess: "tax and cess",
    due: "Left to pay after TDS",
    back: "TDS is more than the tax by",
    futures: "Futures tax is disputed, so this covers spot only.",
    stop: "Stop",
    entry: "Entry",
    pull: "Pull the stop line. The loss stays the same, the size moves.",
    example: "Example candles",
    glass: "Your account",
    even: "You only start making money at {p}.",
    exit: "Drag the exit price",
    tilt: "Drag the exit. The gold strip is what the fees keep.",
    losses: "Drag your losses",
    still: "Pull it all the way. The tax doesn't move.",
    sign: "{p} down: {share} of days",
    you: "You're standing on your entry. The red wall is where the exchange closes you out.",
    borrow: "Leverage is borrowed money. At {x}x, ₹1,000 of yours moves like {big}.",
    own: "At 1x you only use your own money. ₹1,000 moves like ₹1,000.",
    gone: { long: "If the price falls {p}, your ₹1,000 is gone.", short: "If the price rises {p}, your ₹1,000 is gone." },
    earns: { long: "Long: you earn when the price rises.", short: "Short: you earn when the price falls." },
    keep: "Maintenance margin is the small part the exchange makes you keep. 0.5% is usual.",
    stopIs: "Your stop is the price where you admit you were wrong and get out.",
    sized: { long: "Buy {size} worth. If the price drops to {stop}, you're out and {loss} is gone.", short: "Short {size} worth. If the price climbs to {stop}, you're out and {loss} is gone." },
    kept: "The price made you {gross}. Fees took {cost}. You keep {net}.",
    ate: "The price made you {gross}. Fees took {cost}. You still lose {net}.",
    hurt: "The price cost you {gross}. Fees took {cost} more. You lose {net}.",
    taxedSay: "You won {gains} and lost {losses}. The tax only sees the wins: {due}.",
    tds: "TDS is tax the exchange has already cut from your sales.",
  },
  hinglish: {
    account: "Trading account (₹)",
    learn: "Iske peeche ka lesson",
    bad: "Number likho, jaise 50,000",
    same: "Entry aur stop ek hi price nahi ho sakte.",
    saved: "Tumhari saved risk settings se bhara hai.",
    long: "Long",
    short: "Short",
    loss: "Stop laga to loss",
    ofAccount: "account ka {p}",
    before: "Fees se pehle",
    after: "Fees ke baad",
    remains: "Tumhare paas bacha",
    fees: "Fees",
    none: "1x par long mein forced exit nahi hota.",
    taxed: "Jis kamai par tax",
    ignored: "Loss jise tax nahi dekhta",
    cess: "tax aur cess",
    due: "TDS ke baad baaki",
    back: "TDS tax se itna zyada",
    futures: "Futures ke tax par vivaad hai, isliye yahan sirf spot hai.",
    stop: "Stop",
    entry: "Entry",
    pull: "Stop ki line kheencho. Loss wahi rahega, size badlega.",
    example: "Example candles",
    glass: "Tumhara account",
    even: "Kamai {p} ke baad hi shuru hoti hai.",
    exit: "Exit price kheencho",
    tilt: "Exit kheencho. Sunehri patti woh hai jo fees rakh leti hai.",
    losses: "Apna loss kheencho",
    still: "Poora kheench do. Tax hilta hi nahi.",
    sign: "{p} neeche: {share} din",
    you: "Tum apni entry par khade ho. Laal deewar par exchange trade zabardasti band karega.",
    borrow: "Leverage matlab udhaar ka paisa. {x}x par tumhare ₹1,000, {big} ki tarah chalte hain.",
    own: "1x par sirf tumhara apna paisa lagta hai. ₹1,000, ₹1,000 ki tarah chalte hain.",
    gone: { long: "Price {p} gira, to tumhare ₹1,000 gaye.", short: "Price {p} chadha, to tumhare ₹1,000 gaye." },
    earns: { long: "Long: price upar gaya to kamai.", short: "Short: price neeche gaya to kamai." },
    keep: "Maintenance margin woh chhota hissa hai jo exchange rakhwata hai. Aam taur par 0.5%.",
    stopIs: "Stop woh price hai jahan tum maan lete ho ki galat the, aur bahar aa jaate ho.",
    sized: { long: "{size} ka kharido. Price {stop} tak gira, to tum bahar aur {loss} gaye.", short: "{size} ka short karo. Price {stop} tak chadha, to tum bahar aur {loss} gaye." },
    kept: "Price se bana {gross}. Fees le gayi {cost}. Tumhare haath aaya {net}.",
    ate: "Price se bana {gross}. Fees le gayi {cost}. Phir bhi {net} gaya.",
    hurt: "Price se gaya {gross}. Fees upar se {cost}. Kul gaya {net}.",
    taxedSay: "Jeete {gains}, haare {losses}. Tax sirf jeet dekhta hai: {due}.",
    tds: "TDS woh tax hai jo exchange tumhari sale se pehle hi kaat chuka hai.",
  },
};
type Own = (typeof own)["en"];

/** Money typed by a slider looks like money typed by a person. */
const typed = (v: number) => Math.round(v).toLocaleString("en-IN");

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
      <p className="mt-2 text-base">{t.earns[side]}</p>
    </fieldset>
  );
}

function Big({ name, value, tone = "" }: { name: string; value: string; tone?: string }) {
  return (
    <p aria-live="polite">
      <span className="text-lg text-muted">{name}</span>
      <span className={`display num block text-[clamp(2.7rem,1.8rem+3.6vw,5rem)] ${tone}`}>{value}</span>
    </p>
  );
}

const Learn = ({ to, locale }: { to: string; locale: Locale }) => (
  <Link href={href(locale, to)} className="link inline-flex min-h-11 items-center">
    {own[locale].learn}
  </Link>
);

/** One instrument on its own floor: what it is, the thing you hold, and the exact numbers under it. */
function Tool({ id, name, line, children }: { id: string; name: string; line: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-name`} className={`tool tool-${id}`}>
      <div className="shell">
        <div className="tool-head">
          <BigTitle id={`${id}-name`} text={name} className="big-3" />
          <p className="lead max-w-[36ch]">{line}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

export function Calculators({ children, items, locale, falls }: { children: ReactNode; items: Items; locale: Locale; falls: Fall[] }) {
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
    const go = setTimeout(() => {
      setSize((s) => ({ ...s, entry: priceText(entry), stop: priceText(stop) }));
      if (!window.location.hash) document.getElementById("position-size")?.scrollIntoView({ behavior: "instant" });
    }, 0);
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
  const way = profit.side === "long" ? 1 : -1;
  const even = p.entry * (1 + way * p.fees);
  // The slider covers five percent either way, or further when the typed exit is further.
  const span = Math.max(0.05, Math.abs(p.exit / p.entry - 1) || 0);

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

  const signs = useMemo(() => (liq.side === "long" ? falls.filter((f) => f.move >= 0.05) : []), [falls, liq.side]);
  const short = percent(readNumber(size.loss) / account, 1);
  const noWall = wall === null || gap === null || wall <= 0;

  return (
    <>
      <section id="liquidation" aria-labelledby="liquidation-name" className="tool-liquidation">
        <Wall gap={start > 0 && !noWall ? gap : null} falls={signs} sign={(f) => fill(t.sign, { p: percent(f.move, 0), share: percent(f.share, f.share < 0.01 ? 1 : 0) })}>
          <div className="shell brink-top">{children}</div>
          <div className="shell brink-hold">
            <div>
              <h2 id="liquidation-name" className="big-3">
                {items.liquidation.name}
              </h2>
              <p className="mt-2 max-w-[44ch] text-lg font-semibold">{liq.leverage === 1 ? t.own : fill(t.borrow, { x: liq.leverage, big: rupees(liq.leverage * 1000) })}</p>
              <label className="mt-4 block font-semibold">
                <span className="flex items-baseline justify-between">
                  {items.liquidation.inputs.leverage} <span className="display num text-5xl text-gold md:text-6xl">{liq.leverage}x</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={liq.leverage}
                  className="slider brink-slider w-full"
                  onChange={(e) => {
                    touched.current = true;
                    setLiq({ ...liq, leverage: Number(e.target.value) });
                  }}
                />
              </label>
            </div>
            <div className="brink-out num" aria-live="polite">
              {!(start > 0) ? (
                <p className="lead">{t.bad}</p>
              ) : noWall ? (
                <p className="lead">{t.none}</p>
              ) : (
                <>
                  <p>{items.liquidation.output}</p>
                  <p className="display text-[clamp(2.6rem,1.8rem+3vw,4.8rem)]">{priceText(Math.round(wall))}</p>
                  <p className="say">{fill(t.gone[liq.side], { p: percent(gap, 1) })}</p>
                </>
              )}
            </div>
          </div>
        </Wall>
        <div className="shell brink-under">
          <div className="grid gap-5 sm:grid-cols-3">
            <SidePick side={liq.side} onPick={(side) => setLiq({ ...liq, side })} label={items.liquidation.inputs.side} t={t} />
            {field(items.liquidation.inputs.entry, liq.entry, (entry) => setLiq({ ...liq, entry }))}
            {field(items.liquidation.inputs.maintenance, liq.maintenance, (maintenance) => setLiq({ ...liq, maintenance }))}
          </div>
          <div>
            <p>{t.you}</p>
            <p className="mt-3">{t.keep}</p>
            {near && !noWall && liq.side === "long" && <p className="mt-3 font-semibold text-gold">{fill(items.liquidation.warning, { share: percent(near.share, near.share < 0.01 ? 1 : 0) })}</p>}
            <Learn to={items.liquidation.learn} locale={locale} />
          </div>
        </div>
      </section>

      <Tool id="position-size" name={items.positionSize.name} line={items.positionSize.line}>
        {Number.isFinite(amount) ? (
          <div className="size-play">
            <div className="min-w-0">
              <p className="mb-3 text-lg font-semibold">
                {t.stopIs} {t.pull}
              </p>
              <StopChart
                entry={entry}
                stop={stop}
                names={t}
                tag={t.example}
                onEntry={(v) => {
                  touched.current = true;
                  setSize((s) => ({ ...s, entry: priceText(v) }));
                }}
                onStop={(v) => {
                  touched.current = true;
                  setSize((s) => ({ ...s, stop: priceText(v) }));
                }}
              />
            </div>
            <Tank amount={amount} account={account} loss={readNumber(size.loss)} words={{ account: t.glass, loss: t.loss }} />
            <div className="size-out">
              <Big name={items.positionSize.output} value={rupees(amount)} tone={tooBig ? "text-gold" : ""} />
              <p className="say num mt-4" aria-live="polite">
                {fill(t.sized[stop < entry ? "long" : "short"], { size: rupees(amount), stop: priceText(stop), loss: rupees(readNumber(size.loss)) })}
              </p>
              {account > 0 && (
                <p className="num mt-3 border-l-4 border-down pl-4">
                  {t.loss}: <strong>{fill(t.ofAccount, { p: short })}</strong>
                </p>
              )}
              <p className="mt-3 min-h-14 font-semibold text-gold">{tooBig && items.positionSize.warning}</p>
            </div>
          </div>
        ) : (
          <p className="lead min-h-64">{distance === 0 ? t.same : t.bad}</p>
        )}
        <div className="tool-fields">
          {field(items.positionSize.inputs.loss, size.loss, (loss) => setSize({ ...size, loss }))}
          {field(t.account, size.account, (account) => setSize({ ...size, account }))}
          {field(items.positionSize.inputs.entry, size.entry, (entry) => setSize({ ...size, entry }))}
          {field(items.positionSize.inputs.stop, size.stop, (stop) => setSize({ ...size, stop }))}
          {field(items.positionSize.inputs.fees, size.fees, (fees) => setSize({ ...size, fees }))}
        </div>
        {filled && <p className="mt-3 text-muted">{t.saved}</p>}
        <Learn to={items.positionSize.learn} locale={locale} />
      </Tool>

      <Tool id="profit-loss" name={items.profitLoss.name} line={items.profitLoss.line}>
        <div className="scale-play">
          <div className="min-w-0">
            {Number.isFinite(net) ? <ProfitLine entry={p.entry} exit={p.exit} span={span} fees={p.fees} amount={p.amount} long={profit.side === "long"} words={{ before: t.before, after: t.after, fees: t.fees, entry: items.profitLoss.inputs.entry }} /> : <p className="lead min-h-64">{t.bad}</p>}
            {p.entry > 0 && p.exit > 0 && (
              <label className="mt-4 block font-semibold">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  {t.exit} <span className="num text-2xl">{priceText(p.exit)}</span>
                </span>
                <input
                  type="range"
                  min={-200}
                  max={200}
                  value={Math.round(((p.exit / p.entry - 1) / span) * 200)}
                  aria-valuetext={priceText(p.exit)}
                  className="slider w-full"
                  onChange={(e) => {
                    touched.current = true;
                    setProfit({ ...profit, exit: priceText(Number((p.entry * (1 + (Number(e.target.value) / 200) * span)).toPrecision(5))) });
                  }}
                />
              </label>
            )}
          </div>
          <div>
            <p className="text-lg font-semibold">{t.tilt}</p>
            <div className="mt-5">{Number.isFinite(net) && <Big name={items.profitLoss.output} value={`${net > 0 ? "+" : ""}${rupees(net)}`} tone={net < 0 ? "text-[var(--down-text)]" : "text-up"} />}</div>
            {Number.isFinite(net) && <p className="say num mt-3">{fill(gross < 0 ? t.hurt : net < 0 ? t.ate : t.kept, { gross: rupees(Math.abs(gross)), cost: rupees(cost), net: rupees(Math.abs(net)) })}</p>}
            {Number.isFinite(even) && even > 0 && <p className="num mt-4">{fill(t.even, { p: priceText(neat(even)) })}</p>}
            <p className="mt-2 min-h-14 font-semibold text-gold">{gross > 0 && net <= 0 && items.profitLoss.warning}</p>
          </div>
        </div>
        <div className="tool-fields">
          <SidePick side={profit.side} onPick={(side) => setProfit({ ...profit, side })} label={items.profitLoss.inputs.side} t={t} />
          {field(items.profitLoss.inputs.amount, profit.amount, (amount) => setProfit({ ...profit, amount }))}
          {field(items.profitLoss.inputs.entry, profit.entry, (entry) => setProfit({ ...profit, entry }))}
          {field(items.profitLoss.inputs.exit, profit.exit, (exit) => setProfit({ ...profit, exit }))}
          {field(items.profitLoss.inputs.fees, profit.fees, (fees) => setProfit({ ...profit, fees }))}
        </div>
        <Learn to={items.profitLoss.learn} locale={locale} />
      </Tool>

      <Tool id="tax" name={items.tax.name} line={items.tax.line}>
        <div className="tax-play">
          <TaxSteps gains={gains} losses={losses} due={due} words={{ gains: t.taxed, losses: t.ignored, left: t.remains, tax: `31.2% ${t.cess}` }} />
          <div>
            <Big name={items.tax.output} value={rupees(due)} />
            <p className="say num mt-3">{fill(t.taxedSay, { gains: rupees(gains), losses: rupees(losses), due: rupees(due) })}</p>
            <p className="num mt-3 text-lg" aria-live="polite">
              {left >= 0 ? t.due : t.back}: <strong>{rupees(Math.abs(left))}</strong>
            </p>
            <label className="mt-6 block font-semibold">
              {t.losses}
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((losses / Math.max(gains * 2, losses, 1)) * 100)}
                aria-valuetext={rupees(losses)}
                className="slider w-full"
                onChange={(e) => {
                  touched.current = true;
                  setTax({ ...tax, losses: typed((Number(e.target.value) / 100) * Math.max(gains * 2, 1000)) });
                }}
              />
            </label>
            <p>{t.still}</p>
          </div>
        </div>
        <div className="tool-fields">
          {field(items.tax.inputs.gains, tax.gains, (gains) => setTax({ ...tax, gains }))}
          {field(items.tax.inputs.losses, tax.losses, (losses) => setTax({ ...tax, losses }))}
          {field(items.tax.inputs.tds, tax.tds, (tds) => setTax({ ...tax, tds }))}
        </div>
        <p className="mt-5 max-w-[60ch]">
          {t.tds} {items.tax.warning} {t.futures}
        </p>
        <Learn to={items.tax.learn} locale={locale} />
      </Tool>
    </>
  );
}
