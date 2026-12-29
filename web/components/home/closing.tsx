"use client";

import Link from "next/link";
import { useState } from "react";
import { NotForPro } from "@/components/pro/parts";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";

export interface CompareRow {
  name: string;
  free: string;
  pro: string;
}
/** Free and PRO, line by line, with a price that can be switched. */
export function ProCompare({ copy, rows, prices, saves, locale }: { copy: HomeCopy["scene11Pro"]; rows: CompareRow[]; prices: { monthly: string; yearly: string }; saves: string; locale: Locale }) {
  const [yearly, setYearly] = useState(false);
  return (
    <div>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-gold/60 text-xl">
            <td />
            <th className="py-3 pr-4">{copy.compare.free}</th>
            <th className="bg-gold/10 px-4 py-3 text-[#ffe08a]">{copy.compare.pro}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-rule align-top">
              <th scope="row" className="py-3.5 pr-4 font-semibold">
                {r.name}
              </th>
              <td className="py-3.5 pr-4 text-muted">{r.free}</td>
              <td className="bg-gold/10 px-4 py-3.5">{r.pro}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <NotForPro>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <div role="group" className="flex gap-2">
            <button type="button" className="chip" aria-pressed={!yearly} onClick={() => setYearly(false)}>
              {copy.monthly}
            </button>
            <button type="button" className="chip" aria-pressed={yearly} onClick={() => setYearly(true)}>
              {copy.yearly}
            </button>
          </div>
          <p className="display num text-4xl" aria-live="polite">
            {yearly ? prices.yearly : prices.monthly}
          </p>
        </div>
        <p className={`num mt-2 font-semibold text-gold ${yearly ? "" : "invisible"}`}>{saves}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
          <Link href={`${href(locale, "/pro")}#waitlist`} className="btn btn-solid">
            {copy.button.label}
          </Link>
          <Link href={`${href(locale, "/pro")}#compare`} className="link inline-flex min-h-11 items-center">
            {copy.compareButton.label}
          </Link>
        </div>
        <p className="mt-3 text-muted">{copy.note}</p>
      </NotForPro>
    </div>
  );
}

/** Three claims. Touch one and it shows where to check it. */
export function Behind({ copy, words: w, below, locale }: { copy: Pick<HomeCopy["behind"], "title" | "facts" | "button">; words: HomeWords["behind"]; below: number; locale: Locale }) {
  const [at, setAt] = useState(1);
  const links = ["/about", "/academy/guides/we-tested-45-patterns", "/risk"];
  return (
    <section aria-labelledby="behind-title" className="relative z-10 bg-[#efe6d6] py-20 text-[#17120a] md:py-28">
      <div className="shell grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 id="behind-title">{copy.title}</h2>
          <Link href={href(locale, copy.button.href)} className="mt-7 inline-flex min-h-12 items-center border-2 border-current px-6 font-bold hover:bg-[#17120a] hover:text-[#efe6d6]">
            {copy.button.label}
          </Link>
        </div>
        <ul className="border-t-2 border-current">
          {copy.facts.map((f, i) => (
            <li key={f} className="border-b-2 border-current">
              <h3>
                <button type="button" aria-expanded={at === i} onClick={() => setAt(at === i ? -1 : i)} className="flex w-full items-center justify-between gap-5 py-5 text-left text-2xl leading-tight md:text-4xl">
                  {f}
                  <span aria-hidden className={`text-3xl transition-transform ${at === i ? "rotate-45" : ""}`}>
                    +
                  </span>
                </button>
              </h3>
              {at === i && (
                <div className="pb-6">
                  <p className="max-w-[52ch] text-lg">{fill(w.proof[i], { below })}</p>
                  <Link href={href(locale, links[i])} className="mt-1 inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4">
                    {w.links[i]}
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Three made-up scam messages to throw out. The rule behind each one shows once it is blocked. */
export function StaySafe({ copy, words: w, locale }: { copy: HomeCopy["staySafe"]; words: HomeWords["safe"]; locale: Locale }) {
  const [blocked, setBlocked] = useState<number[]>([]);
  return (
    <section aria-labelledby="safe-title" className="relative z-10 bg-bg py-20 md:py-28">
      <div className="shell">
        <h2 id="safe-title" className="max-w-[15ch]">
          {copy.title}
        </h2>
        <p className="lead mt-4" aria-live="polite">
          {blocked.length === 3 ? w.all : w.prompt}
        </p>
        <ul className="mt-10 grid gap-x-7 gap-y-9 md:grid-cols-3">
          {copy.items.map((item, i) => {
            const out = blocked.includes(i);
            const fake = w.fakes[i];
            return (
              <li key={item.title}>
                <button type="button" aria-pressed={out} onClick={() => setBlocked(out ? blocked.filter((x) => x !== i) : [...blocked, i])} className={`fake ${["md:-rotate-2", "md:translate-y-5", "md:rotate-2"][i]}`}>
                  <span className={`block transition-opacity duration-300 ${out ? "opacity-25" : ""}`}>
                    <span className="flex justify-between gap-3 text-base">
                      <strong>{fake.from}</strong>
                      <span>{w.example}</span>
                    </span>
                    <span className="mt-2 block text-lg leading-snug">{fake.text}</span>
                    <span className="mt-3 block font-bold underline underline-offset-4">{w.block}</span>
                  </span>
                  {out && <span className="fake-stamp">{w.blocked}</span>}
                </button>
                <h3 className="mt-7 md:mt-10">{item.title}</h3>
                <p className="mt-1 max-w-[34ch]">{item.line}</p>
              </li>
            );
          })}
        </ul>
        <Link href={href(locale, copy.button.href)} className="btn btn-line mt-11">
          {copy.button.label}
        </Link>
      </div>
    </section>
  );
}
