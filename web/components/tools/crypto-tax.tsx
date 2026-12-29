"use client";

import { useState } from "react";
import type { Locale } from "@/lib/contracts";
import { percent, rupees } from "@/lib/ui/i18n";
import { futuresTaxViews, readNumber, spotTax } from "@/lib/ui/money";
import { NumberField } from "./field";

const copy = {
  en: {
    spot: "Spot trades",
    futures: "Futures",
    kind: "What did you trade?",
    trade: "Trade",
    buy: "Bought for",
    sell: "Sold for",
    add: "Add a trade",
    remove: "Remove",
    invalid: "Write numbers only, like 50,000",
    tax: "Estimated tax",
    base: "30% on profits",
    cess: "4% cess on that tax",
    tds: "1% TDS already cut on sales",
    tdsNote: "TDS is not an extra tax. You claim it as credit when you file.",
    balance: "Still to pay after TDS credit",
    refund: "TDS is more than the tax by",
    losses: (v: string) => `Your ${v} of losing trades does not reduce this tax. Each profit is taxed alone.`,
    limits: "This leaves out surcharge on high incomes, fees and gifts. TDS may not be cut on small yearly totals, and sources disagree on the exact limit.",
    profit: "Futures profit this year",
    slab: "Your income tax slab",
    disputed: "The tax on crypto futures is disputed",
    disputedBody: "No definitive guidance from the tax department was found. People file it in two ways, and the results differ. We will not pick one for you.",
    viewA: "If treated like spot crypto",
    viewANote: "30% plus cess. Often called the cautious reading.",
    viewB: "If treated as business income",
    viewBNote: "Your slab rate plus cess. The slab is applied to the whole amount to keep it simple.",
    ask: "Ask a chartered accountant which one fits you before you file.",
    checked: "Rates checked on 29 December 2026 from secondary sources. A chartered accountant has not reviewed this page yet.",
  },
  hinglish: {
    spot: "Spot trades",
    futures: "Futures",
    kind: "Aapne kya trade kiya?",
    trade: "Trade",
    buy: "Kitne mein kharida",
    sell: "Kitne mein becha",
    add: "Ek aur trade jodo",
    remove: "Hatao",
    invalid: "Sirf number likho, jaise 50,000",
    tax: "Andaazan tax",
    base: "Profit par 30%",
    cess: "Us tax par 4% cess",
    tds: "Bechne par kata hua 1% TDS",
    tdsNote: "TDS alag se tax nahi hai. Return bharte waqt iska credit milta hai.",
    balance: "TDS credit ke baad baaki tax",
    refund: "TDS tax se itna zyada hai",
    losses: (v: string) => `Aapke ${v} ke loss se yeh tax kam nahi hota. Har profit par alag tax lagta hai.`,
    limits: "Isme zyada income wala surcharge, fees aur gifts nahi hain. Chhoti saalana rakam par TDS shayad na kate, aur exact limit par sources alag baat bolte hain.",
    profit: "Is saal ka futures profit",
    slab: "Aapka income tax slab",
    disputed: "Crypto futures ke tax par vivaad hai",
    disputedBody: "Tax department ki koi pakki guidance nahi mili. Log do tareeke se file karte hain, aur dono ka jawab alag aata hai. Hum aapke liye ek nahi chunenge.",
    viewA: "Agar spot crypto jaisa maana",
    viewANote: "30% aur cess. Isko aksar safe wala tareeka kehte hain.",
    viewB: "Agar business income maana",
    viewBNote: "Aapka slab rate aur cess. Aasaan rakhne ke liye poori rakam par slab lagaya hai.",
    ask: "File karne se pehle CA se poochho ki aapke liye kaunsa sahi hai.",
    checked: "Rates 29 December 2026 ko secondary sources se check kiye. CA ne abhi yeh page review nahi kiya hai.",
  },
};

const SLABS = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3];

export function CryptoTaxTool({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [kind, setKind] = useState<"spot" | "futures">("spot");
  const [trades, setTrades] = useState([
    { id: 1, buy: "2,00,000", sell: "3,00,000" },
    { id: 2, buy: "1,60,000", sell: "1,00,000" },
  ]);
  const [profit, setProfit] = useState("1,00,000");
  const [slab, setSlab] = useState(0.2);

  const read = trades.map((x) => ({ buy: readNumber(x.buy), sell: readNumber(x.sell) })).filter((x) => x.buy >= 0 && x.sell >= 0);
  const tax = spotTax(read);
  const views = futuresTaxViews(readNumber(profit) || 0, slab);
  const edit = (id: number, key: "buy" | "sell", v: string) => setTrades((all) => all.map((x) => (x.id === id ? { ...x, [key]: v } : x)));

  return (
    <div>
      <fieldset>
        <legend className="font-bold">{t.kind}</legend>
        <div className="mt-2 grid max-w-md grid-cols-2 gap-2">
          {(["spot", "futures"] as const).map((k) => (
            <label key={k} className="flex min-h-13 cursor-pointer items-center gap-3 rounded-md border-2 border-rule px-4 font-semibold has-checked:border-current">
              <input type="radio" name="kind" className="size-5 accent-[var(--p-accent)]" checked={kind === k} onChange={() => setKind(k)} />
              {t[k]}
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "spot" ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <ol className="grid gap-6">
              {trades.map((x, i) => (
                <li key={x.id}>
                  <div className="flex min-h-11 items-center justify-between">
                    <h2 className="text-xl">
                      {t.trade} {i + 1}
                    </h2>
                    {trades.length > 1 && (
                      <button type="button" className="link min-h-11 text-base" aria-label={`${t.remove}: ${t.trade} ${i + 1}`} onClick={() => setTrades((all) => all.filter((y) => y.id !== x.id))}>
                        {t.remove}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField label={t.buy} prefix="₹" value={x.buy} onChange={(v) => edit(x.id, "buy", v)} invalid={t.invalid} />
                    <NumberField label={t.sell} prefix="₹" value={x.sell} onChange={(v) => edit(x.id, "sell", v)} invalid={t.invalid} />
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" className="btn btn-line mt-6" onClick={() => setTrades((all) => [...all, { id: Math.max(0, ...all.map((y) => y.id)) + 1, buy: "", sell: "" }])}>
              {t.add}
            </button>
          </div>
          <div className="floor self-start rounded-md p-5 md:p-8" aria-live="polite">
            <p className="text-lg">{t.tax}</p>
            <p className="num mt-1 text-5xl font-extrabold leading-none text-accent md:text-6xl">{rupees(tax.tax)}</p>
            {tax.losses > 0 && <p className="mt-3 font-semibold">{t.losses(rupees(tax.losses))}</p>}
            <dl className="num mt-6 grid gap-3 border-t border-rule pt-5">
              {[
                [t.base, rupees(tax.base)],
                [t.cess, rupees(tax.cess)],
                [t.tds, rupees(tax.tds)],
                [tax.balance >= 0 ? t.balance : t.refund, rupees(Math.abs(tax.balance))],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt>{k}</dt>
                  <dd className="shrink-0 text-xl font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-base">{t.tdsNote}</p>
            <p className="mt-3 text-base text-muted">{t.limits}</p>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <h2>{t.disputed}</h2>
          <p className="mt-3 max-w-[62ch]">{t.disputedBody}</p>
          <div className="mt-6 grid max-w-2xl gap-5 sm:grid-cols-2">
            <NumberField label={t.profit} prefix="₹" value={profit} onChange={setProfit} invalid={t.invalid} />
            <div>
              <label htmlFor="slab" className="block font-bold">
                {t.slab}
              </label>
              <select id="slab" className="field mt-1.5" value={slab} onChange={(e) => setSlab(Number(e.target.value))}>
                {SLABS.map((s) => (
                  <option key={s} value={s}>
                    {percent(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="floor mt-8 grid rounded-md md:grid-cols-2" aria-live="polite">
            {[
              [t.viewA, views.asVda, t.viewANote],
              [t.viewB, views.asBusiness, t.viewBNote],
            ].map(([name, value, note], i) => (
              <div key={String(name)} className={`p-5 md:p-8 ${i ? "border-t border-rule md:border-l md:border-t-0" : ""}`}>
                <h3>{name}</h3>
                <p className="num mt-2 text-4xl font-extrabold leading-none">{rupees(Number(value))}</p>
                <p className="mt-3 text-base text-muted">{note}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-lg font-bold">{t.ask}</p>
        </div>
      )}
      <p className="mt-8 border-t border-rule pt-4 text-base text-muted">{t.checked}</p>
    </div>
  );
}
