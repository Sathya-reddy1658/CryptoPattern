"use client";

import { useState, type CSSProperties } from "react";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { signedPercent } from "@/lib/ui/signals";

type View = "setup" | "time" | "mistake";
interface Trade {
  setup: string;
  time: string;
  mistake: string;
  /** After fees. */
  result: number;
}
/** 27 made-up trades: setup, hour, mistake, result in percent. Every number below is worked out from these. */
const TRADES: Trade[] = (
  [
    ["flag", "a", "", 3.1], ["flag", "a", "", 2.4], ["flag", "b", "", 4.2], ["flag", "b", "late", -1.2], ["flag", "a", "", 2.8], ["flag", "b", "", 3.6], ["flag", "c", "late", -1.1], ["flag", "b", "", 1.9],
    ["retest", "a", "", 1.6], ["retest", "a", "", 2.2], ["retest", "c", "late", -1.4], ["retest", "a", "", 1.8], ["retest", "c", "", -1.3], ["retest", "b", "", 2.1], ["retest", "d", "stop", -3.4],
    ["double", "a", "", 1.2], ["double", "c", "late", -1.5], ["double", "b", "", 1.4], ["double", "d", "stop", -3.9], ["double", "c", "", 0.9],
    ["", "d", "revenge", -3.2], ["", "d", "revenge", -4.1], ["", "c", "plan", -1.6], ["", "d", "revenge", -2.9], ["", "b", "plan", 1.1], ["", "d", "plan", -2.4], ["", "c", "stop", -4.0],
  ] as [string, string, string, number][]
).map(([setup, time, mistake, r]) => ({ setup, time, mistake, result: r / 100 }));

const KEYS: Record<View, string[]> = { setup: ["flag", "retest", "double", ""], time: ["a", "b", "c", "d"], mistake: ["", "late", "plan", "stop", "revenge"] };
const names: Record<Locale, Record<View, Record<string, string>>> = {
  en: {
    setup: { flag: "Bull flag", retest: "Retest", double: "Double bottom", "": "No setup written" },
    time: { a: "8 to 12", b: "12 to 16", c: "16 to 20", d: "After midnight" },
    mistake: { "": "No mistake", late: "Entered late", plan: "No plan", stop: "Moved the stop", revenge: "Revenge trade" },
  },
  hinglish: {
    setup: { flag: "Bull flag", retest: "Retest", double: "Double bottom", "": "Setup likha nahi" },
    time: { a: "8 se 12", b: "12 se 16", c: "16 se 20", d: "Raat 12 ke baad" },
    mistake: { "": "Koi galti nahi", late: "Late entry", plan: "Plan nahi tha", stop: "Stop khiskaya", revenge: "Badla trade" },
  },
};
const own = {
  en: { costs: "This one costs you most", each: "{n} trades, {v} on average", total: "{n} trades. Added up: {v}", stop: "Stop this one: {m}", why: "It cost you more than any other habit. Write it on paper and read it before each trade next week.", hold: "One bar is one trade. Tap it to see what happened" },
  hinglish: { costs: "Sabse mehngi yahi hai", each: "{n} trade, average {v}", total: "{n} trade. Total: {v}", stop: "Bas yeh ek band karo: {m}", why: "Is aadat ne sabse zyada paisa khaya. Kaagaz par likho aur agle hafte har trade se pehle padho.", hold: "Ek patti matlab ek trade. Chhuo, dekho kya hua" },
};
const sum = (l: Trade[]) => l.reduce((s, t) => s + t.result, 0);
const groupsOf = (view: View) => KEYS[view].map((key) => ({ key, trades: TRADES.filter((t) => t[view] === key) }));
/** Height of a 1% result, in pixels. The same for a win and a loss. */
const UNIT = 8;
const GAP = 3;

/** Where each block stands: wins stacked up from the line, losses down from it, the biggest nearest the line. */
function pile(view: View) {
  const spots = new Map<Trade, { col: number; y: number }>();
  let [top, bottom] = [0, 0];
  groupsOf(view).forEach((g, col) => {
    let [up, down] = [0, 0];
    for (const x of [...g.trades].sort((a, b) => Math.abs(b.result) - Math.abs(a.result))) {
      const h = Math.abs(x.result) * 100 * UNIT + GAP;
      spots.set(x, { col, y: x.result > 0 ? -(up + h) : down + GAP });
      if (x.result > 0) up += h;
      else down += h;
    }
    [top, bottom] = [Math.max(top, up), Math.max(bottom, down)];
  });
  return { spots, top, bottom };
}
const PILES = { setup: pile("setup"), time: pile("time"), mistake: pile("mistake") };
/** One height for all three views, so nothing below moves when they change. */
const ZERO = Math.ceil(Math.max(...Object.values(PILES).map((p) => p.top)) + 8);
const TALL = Math.ceil(ZERO + Math.max(...Object.values(PILES).map((p) => p.bottom)) + 10);

/** Every trade is a block. Choose how to sort them and they fly into new piles: wins stand up, losses hang down. */
export function JournalRoom({ views, example, locale }: { views: Record<View, string>; example: string; locale: Locale }) {
  const t = own[locale];
  const [view, setView] = useState<View>("setup");
  const [picked, setPicked] = useState<number | null>(null);
  const groups = groupsOf(view);
  const worst = [...groups].sort((a, b) => sum(a.trades) - sum(b.trades))[0].key;
  const { spots } = PILES[view];
  const chosen = picked === null ? null : TRADES[picked];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {(["setup", "time", "mistake"] as const).map((v) => (
          <button key={v} type="button" className="chip" aria-pressed={view === v} onClick={() => setView(v)}>
            {views[v]}
          </button>
        ))}
        <span className="tag tag-example ml-auto">{example}</span>
      </div>
      <div className="piles" style={{ "--n": groups.length, "--zero": `${ZERO}px`, height: TALL } as CSSProperties}>
        <span aria-hidden className="piles-line" />
        {groups.map((g, col) => (
          <span key={col} aria-hidden className={`piles-bed ${g.key === worst ? "piles-worst" : ""}`} style={{ "--col": col } as CSSProperties} />
        ))}
        {TRADES.map((x, i) => {
          const s = spots.get(x)!;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${names[locale][view][x[view]]}, ${signedPercent(x.result, 1)}`}
              onClick={() => setPicked(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(i)}
              className={`pile ${x.result > 0 ? "pile-up" : "pile-down"}`}
              data-on={picked === i}
              style={{ "--col": s.col, "--y": `${s.y.toFixed(1)}px`, height: Math.abs(x.result) * 100 * UNIT, transitionDelay: `${(i * 37) % 260}ms` } as CSSProperties}
            />
          );
        })}
      </div>
      <dl className="num piles-names" style={{ "--n": groups.length } as CSSProperties}>
        {groups.map((g) => (
          <div key={g.key}>
            <dt className="font-bold leading-tight">{names[locale][view][g.key]}</dt>
            <dd className="mt-1 text-base leading-snug">
              <strong className={`text-lg ${sum(g.trades) < 0 ? "text-[var(--down-text)]" : "text-up"}`}>{signedPercent(sum(g.trades) / g.trades.length, 1)}</strong>
              <span className="block text-muted">{g.trades.length} trades</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 min-h-14 border-l-4 border-gold pl-4 text-lg font-semibold" aria-live="polite">
        {chosen
          ? `${names[locale].setup[chosen.setup]}. ${names[locale].time[chosen.time]}. ${names[locale].mistake[chosen.mistake]}. ${signedPercent(chosen.result, 1)}`
          : `${t.costs}: ${names[locale][view][worst]}.`}
        <span className="block text-base font-normal text-muted">{t.hold}</span>
      </p>
    </div>
  );
}

const best = groupsOf("setup").filter((g) => g.key && g.trades.length >= 3).sort((a, b) => sum(b.trades) / b.trades.length - sum(a.trades) / a.trades.length)[0];
const costly = groupsOf("mistake").filter((g) => g.key).sort((a, b) => sum(a.trades) - sum(b.trades))[0];

/** The Sunday page, folded in three. It opens as it comes up the screen, and it is worked out from the same 27 trades. */
export function WeekSheet({ points, note, example, locale }: { points: string[]; note: string; example: string; locale: Locale }) {
  const t = own[locale];
  const n = names[locale];
  const folds = [
    { big: n.setup[best.key], small: fill(t.each, { n: best.trades.length, v: signedPercent(sum(best.trades) / best.trades.length, 1) }), tone: "text-up" },
    { big: n.mistake[costly.key], small: fill(t.total, { n: costly.trades.length, v: signedPercent(sum(costly.trades), 1) }), tone: "text-[var(--down-text)]" },
    { big: fill(t.stop, { m: n.mistake[costly.key] }), small: t.why, tone: "" },
  ];
  return (
    <div className="folder">
      {folds.map((f, i) => (
        <div key={i} className="fold" style={{ "--i": i } as CSSProperties}>
          <p className="flex flex-wrap items-center justify-between gap-2 text-base font-semibold text-[#e2cfa6]">
            {points[i]}
            {i === 0 && <span className="tag tag-example">{example}</span>}
          </p>
          <p className={`display mt-2 text-3xl md:text-4xl ${f.tone}`}>{f.big}</p>
          <p className="num mt-2 max-w-[46ch] text-lg">{f.small}</p>
        </div>
      ))}
      <p className="mt-5 text-muted">{note}</p>
    </div>
  );
}
