"use client";

import { Title } from "@/components/ui/lit";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { signedPercent } from "@/lib/ui/signals";

const own = {
  en: {
    title: "Try to cheat it",
    text: "Drag how far price goes before it turns back. The rules do the rest.",
    tag: "Example, made-up trade",
    reach: "How far price gets",
    at: {
      stop: "Never reaches TP1. The stop takes all of it.",
      tp1: "Touches TP1, then falls back to entry.",
      tp2: "Touches TP2, then falls back to TP1.",
      tp3: "Goes all the way to TP3.",
    },
    fees: "Fees",
    left: "Counted as",
    won: "Won",
    lost: "Lost",
    flat: "Flat",
    parts: ["Half", "Quarter", "Quarter"],
    plain: ["A trade counts as won only if the whole trade made money after fees.", "0.2% comes off every trade for fees. Tax and some other costs are not in it, so a real account does worse.", "If we can't tell what came first, we count the worse result."],
    all: "See every rule, and try to cheat it",
    names: "TP1, TP2 and TP3 are planned prices to take some profit. Entry is where the trade starts. The stop is where it gives up.",
    near: "TP1 very close to entry",
    nearText: "This is why touching TP1 is not a win by itself.",
  },
  hinglish: {
    title: "Isse chakma dekar dikhao",
    text: "Kheencho ki price kitna upar jaakar palta. Baaki kaam rules karenge.",
    tag: "Example, banaya hua trade",
    reach: "Price kahan tak gaya",
    at: {
      stop: "TP1 tak pahuncha hi nahi. Stop ne poora trade band kiya.",
      tp1: "TP1 chhua, phir entry par wapas.",
      tp2: "TP2 chhua, phir TP1 par wapas.",
      tp3: "Seedha TP3 tak gaya.",
    },
    fees: "Fees",
    left: "Ginti mein",
    won: "Jeeta",
    lost: "Haara",
    flat: "Barabar",
    parts: ["Aadha", "Chauthai", "Chauthai"],
    plain: ["Trade tabhi jeeta maante hain jab poore trade mein fees ke baad paisa bana ho.", "Har trade se 0.2% fees katti hai. Tax aur kuch aur kharche isme nahi, isliye asli account ka result isse kam hoga.", "Pata na chale ki pehle kya hua, to hum kharab wala result ginte hain."],
    all: "Saare rules dekho aur aazmao",
    names: "TP1, TP2 aur TP3 pehle se tay price hain jahan thoda profit lete hain. Entry par trade shuru hota hai. Stop par haar maan lete hain.",
    near: "TP1 entry ke bilkul paas",
    nearText: "Isiliye sirf TP1 chhoona jeet nahi hai.",
  },
};
const FEES = 0.002;
const STOP = -0.02;
const SHARE = [0.5, 0.25, 0.25];

/** The counting rules as a machine: one trade goes in, three parts come out, the fee is taken, and only then it has a name. */
export function Counting({ children, rules, locale }: { children: ReactNode; rules: string[]; locale: Locale }) {
  const t = own[locale];
  const [reach, setReach] = useState(2.6);
  const [near, setNear] = useState(false);
  const targets = near ? [0.004, 0.02, 0.04] : [0.02, 0.04, 0.06];
  const top = (reach / 6.4) * (0.064 + 0.012) - 0.012;
  const hit = targets.filter((x) => top >= x).length;
  const moves = hit === 0 ? [STOP, STOP, STOP] : hit === 1 ? [targets[0], 0, 0] : hit === 2 ? [targets[0], targets[1], targets[0]] : targets;
  const result = moves.reduce((a, m, i) => a + m * SHARE[i], 0) - FEES;
  const verdict = result > 0.0005 ? "won" : result < -0.0005 ? "lost" : "flat";
  const y = (v: number) => 90 - ((v + 0.022) / 0.088) * 82;
  const back = hit === 0 ? STOP : hit === 1 ? 0 : hit === 2 ? targets[0] : targets[2];
  const lit = hit === 0 ? [1] : near && hit === 1 ? [0, 1, 2] : [0, 1];
  return (
    <section className="shell count">
      {children}
      <ol className="count-plain">
        {t.plain.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <details className="more">
        <summary>{t.all}</summary>
        <div className="count-all">
          <div className="count-box">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="!text-2xl md:!text-3xl"><Title>{t.title}</Title></h2>
              <span className="tag tag-example">{t.tag}</span>
            </div>
            <p className="mt-2 max-w-[44ch] text-muted">{t.text}</p>
            <p className="mt-2 max-w-[56ch]">{t.names}</p>
            <div className="count-play">
              <div className="count-chart num" aria-hidden>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
                  {[...targets.map((v) => [v, "var(--up)"] as const), [0, "var(--gold)"] as const, [STOP, "var(--down)"] as const].map(([v, ink]) => (
                    <path key={v} d={`M0 ${y(v)}H100`} stroke={ink} strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
                  ))}
                  <path d={`M0 ${y(0)}L14 ${y(Math.max(0.001, top * 0.5))}L24 ${y(top * 0.28)}L58 ${y(top)}${hit < 3 ? `L100 ${y(back)}` : ""}`} fill="none" stroke="var(--fg)" strokeWidth={3} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
                {targets.map((v, i) => (
                  <span key={i} className="count-name text-up" style={{ top: `${y(v)}%` }}>
                    TP{i + 1}
                  </span>
                ))}
                <span className="count-name text-[var(--down-text)]" style={{ top: `${y(STOP)}%` }}>
                  Stop
                </span>
                <span className="count-top" style={{ top: `${y(top)}%` }} />
              </div>
              <div className="count-parts num">
                {SHARE.map((s, i) => (
                  <div
                    key={i}
                    data-down={moves[i] < 0 || undefined}
                    data-zero={moves[i] === 0 || undefined}
                    style={
                      {
                        flexGrow: s,
                        "--size": Math.min(1, Math.abs(moves[i]) / 0.06),
                      } as CSSProperties
                    }
                  >
                    <span>{t.parts[i]}</span>
                    <b>{signedPercent(moves[i], 1)}</b>
                  </div>
                ))}
              </div>
            </div>
            <label className="mt-5 block font-semibold">
              {t.reach}
              <input type="range" min={0} max={6.4} step={0.05} value={reach} onChange={(e) => setReach(Number(e.target.value))} aria-valuetext={t.at[(["stop", "tp1", "tp2", "tp3"] as const)[hit]]} className="slider block w-full" />
            </label>
            <button type="button" className="chip mt-1" aria-pressed={near} onClick={() => setNear(!near)}>
              {t.near}
            </button>
            <div aria-live="polite" className="count-out num">
              <p>{near && hit === 1 ? t.nearText : t.at[(["stop", "tp1", "tp2", "tp3"] as const)[hit]]}</p>
              <p>
                <span className="text-muted">{t.fees}</span> <b>−0.20%</b>
              </p>
              <p>
                <span className="text-muted">{t.left}</span>{" "}
                <b className={verdict === "won" ? "text-up" : verdict === "lost" ? "text-[var(--down-text)]" : "text-gold"}>
                  {t[verdict]} {signedPercent(Math.abs(result) < 1e-9 ? 0 : result)}
                </b>
              </p>
            </div>
          </div>
          <div className="min-w-0">
            <ol className="count-rules !mt-0">
              {rules.map((r, i) => (
                <li key={r} data-lit={lit.includes(i) || undefined}>
                  {r}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </details>
    </section>
  );
}
