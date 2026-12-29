"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BigTitle } from "@/components/home/lower/big-title";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";

const own = {
  en: {
    title: "Luck looks like skill.",
    text: "Toss a fair coin {n} times, once for each finished trade on this page. Then do it again.",
    toss: "Toss {n} more",
    many: "Do 100 rounds",
    heads: "heads",
    range: "Same coin, {r} rounds: from {a} to {b} heads out of {n}. So {n} trades can't tell you if someone is good.",
    same: "Same coin, {r} rounds, {a} heads out of {n} so far. Keep tossing.",
    pile: "Each square is one round. It stands above the number of heads it got.",
    none: "none",
    all: "all {n}",
  },
  hinglish: {
    title: "Kismat bhi hunar lagti hai.",
    text: "Ek seedha sikka {n} baar uchhalo, is page ke har khatam trade ke liye ek baar. Phir dobara karo.",
    toss: "{n} baar aur uchhalo",
    many: "100 round karo",
    heads: "heads",
    range: "Wahi sikka, {r} round: {n} mein kabhi {a}, kabhi {b} heads. Isliye {n} trades se pata nahi chalta ki koi achha hai.",
    same: "Wahi sikka, {r} round, abhi tak {n} mein {a} heads. Uchhalte raho.",
    pile: "Har chaukor ek round hai. Jitne heads aaye, us number ke upar khada hai.",
    none: "ek bhi nahi",
    all: "saare {n}",
  },
};

/** A fair coin, tossed as often as there are finished trades. It shows why a short list proves nothing. */
export function Coin({ count, children, locale }: { count: number; children: ReactNode; locale: Locale }) {
  const t = own[locale];
  const n = Math.max(4, Math.min(40, count));
  // A dozen rounds are already played, so the picture makes its point before anyone touches it.
  const [start] = useState(() => {
    const r = seeded(29);
    return Array.from({ length: 12 }, () => Array.from({ length: n }, () => r() < 0.5));
  });
  const [coins, setCoins] = useState(start[11]);
  const [rounds, setRounds] = useState<number[]>(() => start.map((x) => x.filter(Boolean).length));
  const [turn, setTurn] = useState(0);
  const timer = useRef(0);
  const round = () => Array.from({ length: n }, () => Math.random() < 0.5);
  const toss = () => {
    const next = round();
    setCoins(next);
    setTurn((v) => v + 1);
    setRounds((all) => [...all, next.filter(Boolean).length].slice(-400));
  };
  const many = () => {
    window.clearInterval(timer.current);
    if (!motionAllowed()) {
      setRounds((all) => [...all, ...Array.from({ length: 100 }, () => round().filter(Boolean).length)].slice(-400));
      return;
    }
    let left = 20;
    timer.current = window.setInterval(() => {
      const five = Array.from({ length: 5 }, round);
      setCoins(five[4]);
      setRounds((all) => [...all, ...five.map((x) => x.filter(Boolean).length)].slice(-400));
      if (--left === 0) window.clearInterval(timer.current);
    }, 60);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);

  const heads = coins.filter(Boolean).length;
  const [a, b] = [Math.min(...rounds), Math.max(...rounds)];
  const piles = Array.from({ length: n + 1 }, (_, i) => rounds.filter((x) => x === i).length);
  const highest = Math.max(6, ...piles);
  const text = fill(a === b ? t.same : t.range, { r: rounds.length, a, b, n });
  return (
    <section aria-labelledby="coin-title" className="luck">
      <div className="shell">
        <BigTitle id="coin-title" text={t.title} />
        <p className="lead mt-5 max-w-[48ch]">{fill(t.text, { n })}</p>
        <div className="luck-play">
          <div>
            <ul aria-hidden key={turn} className="luck-coins">
              {coins.map((on, i) => (
                <li key={i} data-heads={on || undefined} style={{ "--i": i } as CSSProperties} />
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-solid" onClick={toss}>
                {fill(t.toss, { n })}
              </button>
              <button type="button" className="btn luck-many" onClick={many}>
                {t.many}
              </button>
            </div>
          </div>
          <div className="min-w-0">
            <div role="img" aria-label={text} className="luck-piles" style={{ "--n": n + 1 } as CSSProperties}>
              {piles.map((x, i) => (
                <span key={i} data-now={i === heads || undefined} style={{ height: `${(x / highest) * 100}%`, "--rows": x } as CSSProperties} />
              ))}
            </div>
            <p className="num luck-scale">
              <span>{t.none}</span>
              <span>
                {heads} {t.heads}
              </span>
              <span>{fill(t.all, { n })}</span>
            </p>
            <p className="mt-2">{t.pile}</p>
          </div>
        </div>
        <p className="say num mt-8 min-h-[2.5em] max-w-[34ch] md:max-w-[46ch]" aria-live="polite">
          {text}
        </p>
        {children}
      </div>
    </section>
  );
}
