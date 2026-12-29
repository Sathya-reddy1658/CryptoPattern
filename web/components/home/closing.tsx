"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { NotForPro } from "@/components/pro/parts";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { ramp, smooth } from "@/lib/ui/trade";
import { BigTitle } from "./lower/big-title";
import { useMoving, useScrub } from "./lower/scrub";

export interface CompareRow {
  name: string;
  free: string;
  pro: string;
}
/** Free and PRO, line by line. A gold shutter lies over each PRO answer and slides away as the line comes up the screen. */
export function ProCompare({ copy, rows, prices, saves, locale }: { copy: HomeCopy["scene11Pro"]; rows: CompareRow[]; prices: { monthly: string; yearly: string }; saves: string; locale: Locale }) {
  const [yearly, setYearly] = useState(false);
  return (
    <div>
      <table className="slats w-full text-left">
        <thead>
          <tr className="border-b border-gold/60 text-xl">
            <td />
            <th className="py-3 pr-4">{copy.compare.free}</th>
            <th className="px-4 py-3 text-[#ffe08a] md:px-7">{copy.compare.pro}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-rule align-top">
              <th scope="row" className="py-4 pr-4 text-lg font-semibold md:text-xl">
                {r.name}
              </th>
              <td className="py-4 pr-4 text-muted md:text-lg">{r.free}</td>
              <td className="slat">{r.pro}</td>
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
          <p className="display num text-5xl md:text-7xl" aria-live="polite">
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

export interface TestedPattern {
  slug: string;
  name: string;
  href: string;
  beat: boolean;
}
/** A newspaper that opens as it comes up the screen. The 45 candles on the front page are the 45 tests. */
export function Behind({ copy, words: w, below, tested, locale }: { copy: Pick<HomeCopy["behind"], "title" | "facts" | "button">; words: HomeWords["behind"]; below: number; tested: TestedPattern[]; locale: Locale }) {
  const [on, setOn] = useState<TestedPattern | null>(null);
  const root = useRef<HTMLElement>(null);
  const moving = useMoving();
  useScrub(root, moving, (_, el) => {
    const at = (window.innerHeight - el.getBoundingClientRect().top) / window.innerHeight;
    el.style.setProperty("--open", smooth(ramp(at, 0.3, 0.85)).toFixed(3));
  });
  const links = ["/about", "/academy/guides/we-tested-45-patterns", "/risk"];
  const pictures = [
    <svg key="years" aria-hidden viewBox="0 0 240 110" className="h-32 w-full" fill="currentColor">
      {[22, 34, 26, 46, 38, 58, 44, 66, 54, 78, 62, 88].map((v, i) => (
        <g key={i}>
          <rect x={i * 20 + 8.5} y={100 - v - 8} width={2} height={34} />
          <rect x={i * 20 + 3} y={100 - v} width={13} height={18} fill={i % 3 === 2 ? "#efe6d6" : "currentColor"} stroke="currentColor" strokeWidth={2} />
        </g>
      ))}
    </svg>,
    <div key="tests">
      <ul className="press-tests">
        {tested.map((p) => (
          <li key={p.slug}>
            <Link href={p.href} aria-label={p.name} onPointerEnter={() => setOn(p)} onFocus={() => setOn(p)} className={p.beat ? "press-beat" : "press-missed"} />
          </li>
        ))}
      </ul>
      <p className="mt-2 min-h-[3.2em] font-semibold" aria-live="polite">
        {on ? on.name : w.touch}
      </p>
    </div>,
    <svg key="stamp" aria-hidden viewBox="0 0 240 110" className="h-32 w-full" fill="none" stroke="#b3122f" strokeWidth={5}>
      <g transform="rotate(-8 120 55)">
        <rect x={46} y={18} width={148} height={74} />
        <path d="M58 30h124v50H58z" strokeWidth={2} />
        <path d="M100 40 140 70M140 40 100 70" strokeWidth={9} />
      </g>
    </svg>,
  ];
  return (
    <section ref={root} aria-labelledby="behind-title" className="press relative z-10" style={{ "--open": 1 } as CSSProperties}>
      <div className="shell">
        <div className="press-top">
          <h2 id="behind-title" className="press-title">
            {copy.title}
          </h2>
        </div>
        <div className="press-fold">
          <ul className="grid gap-x-8 gap-y-10 md:grid-cols-3">
            {copy.facts.map((f, i) => (
              <li key={f} className="press-column">
                {pictures[i]}
                <h3 className="mt-4 text-3xl leading-[1.02] lg:text-4xl">{f}</h3>
                <p className="mt-3 text-lg">{fill(w.proof[i], { below })}</p>
                <Link href={href(locale, links[i])} className="mt-1 inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4">
                  {w.links[i]}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={href(locale, copy.button.href)} className="mt-9 inline-flex min-h-13 items-center border-2 border-current px-7 text-lg font-bold hover:bg-[#17120a] hover:text-[#efe6d6]">
            {copy.button.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A phone full of made-up scam messages. Tap one and it is cut in two; the rule it broke lights up beside the phone. */
export function StaySafe({ copy, words: w, locale }: { copy: HomeCopy["staySafe"]; words: HomeWords["safe"]; locale: Locale }) {
  const [blocked, setBlocked] = useState<number[]>([]);
  return (
    <section aria-labelledby="safe-title" className="relative z-10 overflow-clip bg-[linear-gradient(#090b12,var(--night))] py-20 md:py-28">
      <div className="shell grid items-center gap-x-14 gap-y-10 lg:grid-cols-[1fr_24rem_1fr]">
        <div className="self-start lg:pt-8">
          <BigTitle id="safe-title" text={copy.title} />
          <p className="lead mt-5 max-w-[26ch]" aria-live="polite">
            {blocked.length === 3 ? w.all : w.prompt}
          </p>
          <Link href={href(locale, copy.button.href)} className="btn btn-line mt-8 max-lg:hidden">
            {copy.button.label}
          </Link>
        </div>
        <div className={`handset ${blocked.length === 3 ? "handset-calm" : ""}`}>
          <span aria-hidden className="handset-notch" />
          <ul className="grid gap-4">
            {w.fakes.map((fake, i) => {
              const out = blocked.includes(i);
              const message = (
                <>
                  <span className="flex justify-between gap-3 text-base">
                    <strong>{fake.from}</strong>
                    <span className="shrink-0">{w.example}</span>
                  </span>
                  <span className="mt-1.5 block text-lg leading-snug">{fake.text}</span>
                  <span className="mt-2 block font-bold underline underline-offset-4">{w.block}</span>
                </>
              );
              return (
                <li key={fake.from}>
                  <button type="button" aria-pressed={out} onClick={() => setBlocked(out ? blocked.filter((x) => x !== i) : [...blocked, i])} className="scam" style={{ "--i": i } as CSSProperties}>
                    <span className="scam-half scam-a">{message}</span>
                    <span aria-hidden className="scam-half scam-b">
                      {message}
                    </span>
                    <span aria-hidden={!out} className="scam-stamp">
                      {w.blocked}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <ul className="grid gap-8 lg:gap-12">
          {copy.items.map((item, i) => (
            <li key={item.title} className={`oath ${blocked.includes(i) ? "oath-on" : ""}`}>
              <h3 className="text-3xl md:text-4xl">{item.title}</h3>
              <p className="mt-1.5 max-w-[30ch] text-lg">{item.line}</p>
            </li>
          ))}
        </ul>
        <Link href={href(locale, copy.button.href)} className="btn btn-line lg:hidden">
          {copy.button.label}
        </Link>
      </div>
    </section>
  );
}
