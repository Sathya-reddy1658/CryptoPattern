"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BigTitle } from "@/components/home/lower/big-title";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { motionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";

const own = {
  en: {
    title: "Luck looks like skill.",
    text: "Each line is a fair coin, tossed {n} times: once for each finished trade on this page. Heads goes up, tails goes down.",
    toss: "Toss {n} more",
    many: "Do 100 rounds",
    range: "{r} rounds, same coin. The best got {b} heads out of {n}, the worst {a}. So {n} trades can't tell you if someone is good.",
    same: "{r} rounds, {a} heads out of {n} so far. Keep tossing.",
    up: "More heads",
    down: "More tails",
    now: "Gold: the latest round, {h} heads",
  },
  hinglish: {
    title: "Kismat bhi hunar lagti hai.",
    text: "Har line ek seedha sikka hai, {n} baar uchhala: is page ke har khatam trade ke liye ek baar. Heads upar, tails neeche.",
    toss: "{n} baar aur uchhalo",
    many: "100 round karo",
    range: "{r} round, wahi sikka. Sabse achhe mein {n} mein se {b} heads, sabse bure mein {a}. Isliye {n} trades se pata nahi chalta ki koi achha hai.",
    same: "{r} round, abhi tak {n} mein {a} heads. Uchhalte raho.",
    up: "Heads zyada",
    down: "Tails zyada",
    now: "Golden: aakhri round, {h} heads",
  },
};
/** More lines than this only make the picture slower, not clearer. */
const KEEP = 240;
const headsOf = (round: boolean[]) => round.filter(Boolean).length;

/** A fair coin, tossed as often as there are finished trades. It shows why a short list proves nothing. */
export function Coin({ count, children, locale }: { count: number; children: ReactNode; locale: Locale }) {
  const t = own[locale];
  const n = Math.max(1, Math.min(40, count));
  // A dozen rounds are already played, so the picture makes its point before anyone touches it.
  const [rounds, setRounds] = useState<boolean[][]>(() => {
    const r = seeded(29);
    return Array.from({ length: 12 }, () => Array.from({ length: n }, () => r() < 0.5));
  });
  // Every round counts for the sentence, also those no longer drawn.
  const [seen, setSeen] = useState(() => ({ total: 12, a: Math.min(...rounds.map(headsOf)), b: Math.max(...rounds.map(headsOf)) }));
  const [turn, setTurn] = useState(0);
  const timer = useRef(0);
  const add = (k: number) => {
    const more = Array.from({ length: k }, () => Array.from({ length: n }, () => Math.random() < 0.5));
    setRounds((all) => [...all, ...more].slice(-KEEP));
    const got = more.map(headsOf);
    setSeen((v) => ({ total: v.total + k, a: Math.min(v.a, ...got), b: Math.max(v.b, ...got) }));
  };
  const toss = () => {
    add(1);
    setTurn((v) => v + 1);
  };
  const many = () => {
    window.clearInterval(timer.current);
    if (!motionAllowed()) return add(100);
    let left = 20;
    timer.current = window.setInterval(() => {
      add(5);
      if (--left === 0) window.clearInterval(timer.current);
    }, 60);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);

  const { total, a, b } = seen;
  // Room for nearly every round there can be. The rare one beyond it runs along the edge.
  const reach = Math.min(n, Math.ceil(3 * Math.sqrt(n)));
  const path = (round: boolean[]) => {
    let at = 0;
    return `M0 ${reach}` + round.map((on, i) => `L${i + 1} ${reach - Math.max(-reach, Math.min(reach, (at += on ? 1 : -1)))}`).join("");
  };
  const text = fill(a === b ? t.same : t.range, { r: total, a, b, n });
  return (
    <section aria-labelledby="coin-title" className="luck">
      <div className="shell">
        <BigTitle id="coin-title" text={t.title} />
        <p className="lead mt-5 max-w-[56ch]">{fill(t.text, { n })}</p>
        <div role="img" aria-label={text} className="luck-chart">
          <svg key={turn} data-new={turn > 0 || undefined} viewBox={`0 ${-0.5} ${n} ${reach * 2 + 1}`} preserveAspectRatio="none" aria-hidden>
            <path className="luck-old" d={rounds.slice(0, -1).map(path).join("")} />
            <path className="luck-even" d={`M0 ${reach}L${n} ${reach}`} />
            <path className="luck-now" d={path(rounds.at(-1)!)} />
          </svg>
          <span className="luck-name top-2">{t.up}</span>
          <span className="luck-name bottom-2">{t.down}</span>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-solid" onClick={toss}>
            {fill(t.toss, { n })}
          </button>
          <button type="button" className="btn btn-line" onClick={many}>
            {t.many}
          </button>
          <p className="num font-semibold text-gold">{fill(t.now, { h: headsOf(rounds.at(-1)!) })}</p>
        </div>
        <p className="say num mt-6 min-h-[2.5em] max-w-[34ch] md:max-w-[50ch]" aria-live="polite">
          {text}
        </p>
        {children}
      </div>
    </section>
  );
}
