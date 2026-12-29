"use client";

import { useState } from "react";
import type { Locale } from "@/lib/contracts";
import { percent, rupees } from "@/lib/ui/i18n";
import { positionSize, readNumber } from "@/lib/ui/money";
import { NumberField } from "./field";

const copy = {
  en: {
    account: "Your account",
    risk: "How much of it can this one trade lose?",
    riskHint: "Many teaching examples use 1%. You choose.",
    entry: "Entry price",
    stop: "Stop-loss price",
    priceHint: "Use the same unit for both, ₹ or USDT.",
    invalid: "Write numbers only, like 50,000",
    lose: "If the stop is hit, you lose about",
    left: (v: string) => `${v} stays in your account.`,
    position: "Position size",
    units: "Units",
    distance: "Stop distance",
    borrow: "This position is bigger than your account, so it would need borrowed money. Move the stop further away or risk less.",
    whole: "Without a stop, the same position could lose far more than this.",
    empty: "Fill all four boxes with different entry and stop prices to see the size.",
    note: "Fees, slippage and fast price jumps are not included. In a sudden fall you can lose more than the number above.",
  },
  hinglish: {
    account: "Aapka account",
    risk: "Is ek trade mein kitna jaa sakta hai?",
    riskHint: "Sikhane ke liye aksar 1% lete hain. Faisla aapka.",
    entry: "Entry price",
    stop: "Stop-loss price",
    priceHint: "Dono ek hi unit mein likho, ₹ ya USDT.",
    invalid: "Sirf number likho, jaise 50,000",
    lose: "Stop laga toh lagbhag itna jaayega",
    left: (v: string) => `${v} account mein bachega.`,
    position: "Position size",
    units: "Units",
    distance: "Stop kitni door",
    borrow: "Yeh position aapke account se badi hai, matlab udhaar ka paisa lagega. Stop door rakho ya risk kam karo.",
    whole: "Stop nahi lagaya toh isi position mein isse bahut zyada jaa sakta hai.",
    empty: "Chaaron box bharo. Entry aur stop alag hone chahiye.",
    note: "Fees, slippage aur achanak jump isme nahi hain. Tez giravat mein upar wale number se zyada bhi jaa sakta hai.",
  },
};

export function PositionSizeTool({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [account, setAccount] = useState("50,000");
  const [risk, setRisk] = useState("1");
  const [entry, setEntry] = useState("100");
  const [stop, setStop] = useState("95");
  const acc = readNumber(account);
  const r = positionSize(acc, readNumber(risk), readNumber(entry), readNumber(stop));
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="grid content-start gap-5">
        <NumberField label={t.account} prefix="₹" value={account} onChange={setAccount} invalid={t.invalid} />
        <NumberField label={t.risk} suffix="%" value={risk} onChange={setRisk} hint={t.riskHint} invalid={t.invalid} />
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField label={t.entry} value={entry} onChange={setEntry} hint={t.priceHint} invalid={t.invalid} />
          <NumberField label={t.stop} value={stop} onChange={setStop} invalid={t.invalid} />
        </div>
      </div>
      <div className="floor rounded-md p-5 md:p-8" aria-live="polite">
        {r ? (
          <>
            <p className="text-lg">{t.lose}</p>
            <p className="num mt-1 text-5xl font-extrabold leading-none text-accent md:text-6xl">{rupees(r.risk)}</p>
            <p className="mt-2">{t.left(rupees(acc - r.risk))}</p>
            <dl className="num mt-6 grid gap-3 border-t border-rule pt-5">
              {[
                [t.position, rupees(r.position)],
                [t.units, r.units.toLocaleString("en-IN", { maximumSignificantDigits: 5 })],
                [t.distance, percent(r.stopDistance, 2)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt>{k}</dt>
                  <dd className="text-2xl font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 font-semibold">{r.needsBorrowing ? t.borrow : t.whole}</p>
          </>
        ) : (
          <p className="text-lg font-semibold">{t.empty}</p>
        )}
        <p className="mt-4 text-base text-muted">{t.note}</p>
      </div>
    </div>
  );
}
