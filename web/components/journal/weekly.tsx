"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSignInLink } from "@/components/account/account-menu";
import "@/components/account/account.css";
import { GlowScene } from "@/components/account/glow/glow-scene";
import { ProLock } from "@/components/account/pro-lock";
import type { JournalGroup, JournalMistake, JournalResponse, JournalTrade, Locale, WeeklyFix, WeeklyReviewResponse } from "@/lib/contracts";
import { readAccount } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { useRemote } from "@/lib/ui/remote";
import { accountStore } from "@/lib/ui/store";
import "./journal.css";
import "./weekly.css";
import { mistakeNames, signed, toneOf } from "./words";

const loadTrades = () => import("@/components/account/glow/trades").then((m) => m.default);

const copy = {
  en: {
    minus: "Together they lost {sum}.",
    plus: "Together they made {sum}.",
    madeOf: "{wins} of {trades} made money",
    daysText: "Each line is one trade, on the day it ended. Up: it made money. Down: it lost money.",
    wonOf: "This week, {wins} of {trades} trades made money",
    outText: "This page reads the trades you wrote down and picks the one habit that costs you the most.",
    outTitle: "One thing to fix, every Sunday",
    page: "Your week",
    back: "Your journal",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    pick: "Choose a week",
    quiet: "A quiet week",
    waiting: "Too early to say",
    signIn: "Sign in",
    loading: "Adding up your week",
    failed: "This did not load. Check your internet and try again.",
    again: "Try again",
    earlier: "Week before",
    later: "Week after",
    running: "This week is still running",
    average: "Average for each trade this week",
    before: "Week before: {v}",
    noBefore: "Nothing closed the week before",
    empty: "No trade ended in this week. Not trading is allowed too.",
    fixTitle: "Next week, change one thing",
    worked: "What worked best",
    workedText: "Since {from}, on trades where you wrote \"{reason}\" as your reason. Of the reasons you use often, this one worked best.",
    mistake: "Your most expensive habit",
    mistakeText: "Since {from}: {wins} of {trades} made money.",
    numbers: "Show all the numbers",
    win: "Average win",
    loss: "Average loss",
    noStop: "Trades without a safety exit (stop)",
    fees: "Fees",
    feesShare: "{share} of what your winners made",
    basis: "The advice uses your {trades} finished trades from {from} to {to}. One week alone is too short.",
    few: "This week is counted. What it means has to wait.",
    habit: {
      "no-plan": ["Write your plan before you buy", "You marked trades with no plan."],
      "no-stop": ["Decide your exit before you buy", "You marked trades with no safety exit, the price where you get out if you were wrong."],
      "moved-stop": ["Leave your safety exit where it is", "You marked trades where you moved the price you planned to get out at."],
      "too-big": ["Put less money in each trade", "You marked trades where you put in too much money."],
      "entered-late": ["If you missed it, let it go", "You marked trades where you got in too late."],
      "closed-early": ["Stay until your planned exit", "You marked trades where you got out too early."],
      "revenge-trade": ["After a loss, stop for the day", "You marked trades you only made to win money back."],
      other: ["Drop the habit you marked", "You marked trades with \"Something else\"."],
    } satisfies Record<JournalMistake, [string, string]>,
    habitWon: "Since {from} there were {trades}, and {wins} made money.",
    fix: {
      "use-a-stop": ["Decide your exit before you buy", "{n} of your last {trades} trades had no safety exit: the price where you get out if you were wrong. Traders call it a stop."],
      "costliest-mistake": ["", ""],
      "losses-too-big": ["Get out of losing trades sooner", "Your average loss is {loss}, your average win only {win}. Leave at the price you planned, not later."],
      "fees-too-high": ["Trade less often", "Fees ate {share} of what your winning trades made. Skip the trades you are unsure about."],
      "keep-going": ["Change nothing", "No habit is costing you much. Do the same next week, with the same amount of money."],
    } satisfies Record<WeeklyFix, [string, string]>,
    lesson: "Read the lesson",
    made: "Made-up trades",
  },
  hinglish: {
    minus: "Sab mila ke {sum} gaya.",
    plus: "Sab mila ke {sum} kamaaya.",
    madeOf: "{trades} mein se {wins} mein paisa bana",
    daysText: "Har line ek trade hai, jis din khatam hua. Upar: paisa kamaaya. Neeche: paisa gaya.",
    wonOf: "Is hafte {trades} mein se {wins} trades mein paisa bana",
    outText: "Yeh page aapke likhe hue trades padhta hai aur sabse mehngi aadat chunta hai.",
    outTitle: "Har Sunday, theek karne ki ek cheez",
    page: "Aapka hafta",
    back: "Aapka journal",
    days: ["Som", "Man", "Budh", "Guru", "Shuk", "Shani", "Ravi"],
    pick: "Hafta chuno",
    quiet: "Shaant hafta",
    waiting: "Abhi kehna jaldi hai",
    signIn: "Sign in karo",
    loading: "Aapke hafte ka hisaab ho raha hai",
    failed: "Yeh load nahi hua. Internet check karo aur phir try karo.",
    again: "Phir se try karo",
    earlier: "Pichla hafta",
    later: "Agla hafta",
    running: "Yeh hafta abhi chal raha hai",
    average: "Is hafte har trade ka average",
    before: "Pichle hafte: {v}",
    noBefore: "Pichle hafte kuch band nahi hua",
    empty: "Is hafte koi trade khatam nahi hua. Trade na karna bhi theek hai.",
    fixTitle: "Agle hafte bas ek cheez badlo",
    worked: "Sabse accha kya chala",
    workedText: "{from} se, un trades par jinki wajah aapne \"{reason}\" likhi. Jo wajah aap aksar likhte ho, unmein yeh sabse acchi chali.",
    mistake: "Sabse mehngi aadat",
    mistakeText: "{from} se: {trades} mein se {wins} mein paisa bana.",
    numbers: "Saare numbers dikhao",
    win: "Average jeet",
    loss: "Average loss",
    noStop: "Bina safety exit (stop) ke trades",
    fees: "Fees",
    feesShare: "Jeete hue trades ki kamaai ka {share}",
    basis: "Yeh salaah {from} se {to} tak ke {trades} khatam trades se nikli hai. Sirf ek hafta kam hota hai.",
    few: "Yeh hafta gin liya. Uska matlab nikaalne ke liye thoda rukna padega.",
    habit: {
      "no-plan": ["Khareedne se pehle plan likho", "Aapne bina plan wale trades mark kiye."],
      "no-stop": ["Khareedne se pehle nikalna tay karo", "Aapne woh trades mark kiye jinmein safety exit nahi tha, yaani galat hone par nikalne ka price."],
      "moved-stop": ["Safety exit ko mat chhedo", "Aapne woh trades mark kiye jinmein nikalne ka tay price badla."],
      "too-big": ["Har trade mein kam paisa lagao", "Aapne woh trades mark kiye jinmein zyada paisa lagaya."],
      "entered-late": ["Chhoot gaya to jaane do", "Aapne woh trades mark kiye jinmein der se ghuse."],
      "closed-early": ["Jahan socha tha wahin niklo", "Aapne woh trades mark kiye jinse jaldi nikal gaye."],
      "revenge-trade": ["Loss ke baad us din ruk jao", "Aapne woh trades mark kiye jo sirf loss wapas laane ke liye liye."],
      other: ["Jo aadat mark ki, use chhodo", "Aapne \"Kuch aur\" wale trades mark kiye."],
    } satisfies Record<JournalMistake, [string, string]>,
    habitWon: "{from} se aise {trades} the, aur {wins} mein paisa bana.",
    fix: {
      "use-a-stop": ["Khareedne se pehle nikalna tay karo", "{trades} mein se {n} trades par safety exit nahi tha: jis price par galat hone par nikal jaate ho. Traders ise stop kehte hain."],
      "costliest-mistake": ["", ""],
      "losses-too-big": ["Nuksaan wale trade se jaldi niklo", "Average nuksaan {loss} hai, average jeet sirf {win}. Jo price socha tha wahin niklo, baad mein nahi."],
      "fees-too-high": ["Kam trade karo", "Jeete hue trades ki kamaai ka {share} fees kha gayi. Jis trade par doubt ho, chhod do."],
      "keep-going": ["Kuch mat badlo", "Koi aadat mehngi nahi pad rahi. Agle hafte bhi yahi karo, utne hi paise se."],
    } satisfies Record<WeeklyFix, [string, string]>,
    lesson: "Lesson padho",
    made: "Banaye hue trades",
  },
};
type Words = (typeof copy)["en"];

const lessons: Record<WeeklyFix, string> = {
  "use-a-stop": "entries-stops-targets",
  "costliest-mistake": "keep-a-journal",
  "losses-too-big": "entries-stops-targets",
  "fees-too-high": "orders-and-costs",
  "keep-going": "keep-a-journal",
};

const DAY = 86_400_000;
const move = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const group = (key: string | null, trades: number, wins: number, averageResult: number): JournalGroup => ({ key, trades, wins, averageResult, totalAmount: null, averageR: null });
/** Made up, always shown with the Example label. */
const example: WeeklyReviewResponse = {
  week: { from: "2026-12-14", to: "2026-12-20", finished: true },
  thisWeek: group(null, 6, 2, -0.0041),
  previousWeek: group(null, 5, 3, 0.0062),
  basis: { from: "2026-09-22", to: "2026-12-20", trades: 34, needed: 10 },
  findings: { worked: group("Bull flag", 9, 5, 0.0128), costliestMistake: { ...group(null, 7, 1, -0.0191), key: "revenge-trade", totalResult: -0.1337 }, fix: "costliest-mistake", withoutStop: 3, averageWin: 0.024, averageLoss: -0.017, fees: 1840, feesShare: 0.11 },
};

interface DayTrade {
  id: string;
  /** Monday is 0. The day it closed, in India. */
  day: number;
  result: number;
}
/** Six results that give the example's numbers: two won, −0.41% on average. */
const exampleDays: DayTrade[] = ([[0, 0.019], [1, -0.011], [3, 0.0124], [3, -0.017], [4, -0.014], [5, -0.014]] as const).map(([d, result], i) => ({ id: `example-${i}`, day: d, result }));

/** Seven dates of the week in India, for a trade's closing time. Outside of it: -1. */
const dayIn = (from: string, closedAt: string) => {
  const n = Math.floor((Date.parse(closedAt) - Date.parse(`${from}T00:00:00+05:30`)) / DAY);
  return n >= 0 && n < 7 ? n : -1;
};
/** The week's own candles. Null until every trade the review counted is found, so the picture never shows less than the numbers. */
function useWeekTrades(data: WeeklyReviewResponse): DayTrade[] | null {
  const [found, setFound] = useState<{ of: string; list: DayTrade[] } | null>(null);
  const from = data.week.from;
  const wanted = data.thisWeek?.trades ?? 0;
  const of = `${from}/${wanted}/${data.thisWeek?.averageResult}`;
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    const read = async () => {
      const all: JournalTrade[] = [];
      let cursor: string | undefined;
      for (let i = 0; i < 12; i++) {
        const page: JournalResponse = await readAccount.journal(cursor);
        if (!here) return;
        all.push(...page.trades);
        const list = all.flatMap((x) => {
          const d = x.paper || !x.closedAt || x.result === null ? -1 : dayIn(from, x.closedAt);
          return d < 0 ? [] : [{ id: x.id, day: d, result: x.result! }];
        });
        if (list.length === wanted) return setFound({ of, list });
        if (!page.nextCursor) return;
        cursor = page.nextCursor;
      }
    };
    read().catch(() => {});
    return () => {
      here = false;
    };
  }, [from, wanted, of]);
  if (!wanted) return [];
  return found?.of === of ? found.list : null;
}

export function Weekly({ locale, tooFew }: { locale: Locale; tooFew: string }) {
  const t = copy[locale];
  const { signedIn, pro } = accountStore.use();
  const signIn = useSignInLink(locale);
  return (
    <>
      <Link href={href(locale, "/journal")} className="link inline-flex min-h-11 items-center">
        {t.back}
      </Link>
      {signedIn && pro ? (
        <h1 className="mt-1 text-3xl"><Title>{t.page}</Title></h1>
      ) : (
        <>
          <h1 className="journal-title mt-2"><Title>{t.outTitle}</Title></h1>
          <p className="lead mt-5 max-w-[50ch]">{t.outText}</p>
        </>
      )}
      <div className="mt-6">
        {signedIn && pro ? (
          <Mine locale={locale} t={t} tooFew={tooFew} />
        ) : (
          <>
            <ProLock locale={locale} title={locale === "en" ? "A finished page looks like this" : "Poora panna aisa dikhta hai"} text="">
              <p className="mb-4">
                <span className="tag tag-example">Example</span> <span className="text-muted">{t.made}</span>
              </p>
              <Sheet data={example} trades={exampleDays} locale={locale} t={t} tooFew={tooFew} />
            </ProLock>
            {!signedIn && (
              <Link href={signIn} className="btn btn-line mt-6">
                {t.signIn}
              </Link>
            )}
          </>
        )}
      </div>
    </>
  );
}

interface MineProps {
  locale: Locale;
  t: Words;
  tooFew: string;
}
function Mine({ locale, t, tooFew }: MineProps) {
  // Empty means the last finished week, which only the server's clock decides.
  const [week, setWeek] = useState<string | undefined>();
  const { data, failed, reload } = useRemote<WeeklyReviewResponse>(useCallback(() => readAccount.weeklyReview(week), [week]));
  if (!data)
    return (
      <div role="status" className="min-h-[40rem]">
        <p className="lead">{failed ? t.failed : t.loading}</p>
        {failed && (
          <button type="button" className="btn btn-line mt-4" onClick={() => void reload()}>
            {t.again}
          </button>
        )}
      </div>
    );
  return (
    <>
      <div role="group" aria-label={t.pick} className="mb-4 flex flex-wrap gap-3">
        <button type="button" className="chip" onClick={() => setWeek(move(data.week.from, -7))}>
          ← {t.earlier}
        </button>
        <button type="button" className="chip disabled:opacity-40" disabled={!data.week.finished} onClick={() => setWeek(move(data.week.from, 7))}>
          {t.later} →
        </button>
      </div>
      {failed && (
        <p role="alert" className="mb-4 font-semibold text-gold">
          {t.failed}
        </p>
      )}
      <WithDays data={data} locale={locale} t={t} tooFew={tooFew} />
    </>
  );
}
function WithDays(props: MineProps & { data: WeeklyReviewResponse }) {
  return <Sheet {...props} trades={useWeekTrades(props.data)} />;
}

/** The page itself: the one fix on top, the seven days it came from, then the reasons. */
function Sheet({ data, trades, locale, t, tooFew }: MineProps & { data: WeeklyReviewResponse; trades: DayTrade[] | null }) {
  const { week, thisWeek: now, previousWeek: old, basis, findings: f } = data;
  const costly = f?.costliestMistake;
  const values = {
    n: f?.withoutStop ?? 0,
    trades: basis.trades,
    loss: percent(Math.abs(f?.averageLoss ?? 0), 1),
    win: percent(f?.averageWin ?? 0, 1),
    share: percent(f?.feesShare ?? 0),
  };
  const habit = f?.fix === "costliest-mistake" && costly ? t.habit[costly.key as JournalMistake] : null;
  const [order, why] = f ? (habit ?? t.fix[f.fix]) : ["", ""];
  const max = Math.max(f?.averageWin ?? 0, -(f?.averageLoss ?? 0), 0.0001);
  return (
    <article className="sunday" aria-live="polite">
      <header className="sunday-top num">
        <h2 className="text-xl font-semibold">
          {day(week.from)} - {day(week.to)}
        </h2>
        {!week.finished && <p className="font-semibold text-gold">{t.running}</p>}
      </header>

      <div key={week.from} className="sunday-fix">
        {f ? (
          <>
            <h3 className="arrive text-lg font-semibold text-gold">{t.fixTitle}</h3>
            <p className="arrive display sunday-word" style={{ "--i": 1 } as React.CSSProperties}>
              {order}
            </p>
            <p className="arrive lead mt-4 max-w-[52ch]" style={{ "--i": 2 } as React.CSSProperties}>
              {fill(why, values)} {habit && costly && fill(t.habitWon, { wins: costly.wins, trades: costly.trades, from: day(basis.from) })}
            </p>
            <Link href={href(locale, `/academy/${lessons[f.fix]}`)} className="link mt-2 inline-flex min-h-11 items-center">
              {t.lesson}
            </Link>
          </>
        ) : (
          <>
            <p className="arrive display sunday-word">{t.waiting}</p>
            <div aria-hidden className="mt-6 grid h-10 max-w-md grid-cols-10 items-end gap-2">
              {Array.from({ length: basis.needed }, (_, i) => (
                <span key={i} className={`h-full border-l-2 ${i < basis.trades ? "border-gold" : "border-white/20"}`} />
              ))}
            </div>
            <p className="mt-5 text-xl font-semibold">{fill(tooFew, { count: basis.trades })}</p>
            {now && <p className="mt-2 text-muted">{t.few}</p>}
          </>
        )}
      </div>

      {now ? (
        <div className="sunday-week">
          <h3 className="num text-2xl md:text-3xl">{fill(t.wonOf, { wins: now.wins, trades: now.trades })}</h3>
          {now.totalAmount !== null && now.totalAmount !== 0 && <p className={`num mt-1 text-lg font-semibold ${toneOf(now.totalAmount)}`}>{fill(now.totalAmount > 0 ? t.plus : t.minus, { sum: rupees(Math.abs(now.totalAmount)) })}</p>}
          <p className="mt-2 text-muted">{t.daysText}</p>
          <Days key={week.from} trades={trades} t={t} />
        </div>
      ) : (
        <div className="sunday-part">
          <h3 className="text-3xl">{t.quiet}</h3>
          <p className="lead mt-2">{t.empty}</p>
        </div>
      )}

      {f?.worked && (
        <section className="sunday-part sunday-keep">
          <h3 className="text-lg font-semibold text-up">{t.worked}</h3>
          <p className="display num mt-1 text-3xl">{fill(t.madeOf, { wins: f.worked.wins, trades: f.worked.trades })}</p>
          <p className="num mt-1 text-lg">{fill(t.workedText, { reason: f.worked.key ?? "", from: day(basis.from) })}</p>
        </section>
      )}

      {f && (
        <details className="sunday-part num">
          <summary className="link inline-flex min-h-11 items-center">{t.numbers}</summary>
          <div className="mt-4 grid gap-3">
            {([[t.win, f.averageWin, "bg-up"], [t.loss, f.averageLoss, "bg-down"]] as const).map(
              ([name, v, colour]) =>
                v !== null && (
                  <div key={name} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3">
                    <span>{name}</span>
                    <span className={`h-1 ${colour}`} style={{ width: `${(Math.abs(v) / max) * 100}%` }} />
                    <strong className="text-right">{signed(v)}</strong>
                  </div>
                ),
            )}
          </div>
          <dl className="mt-5 grid gap-2">
            {now && (
              <Fact name={t.average}>
                <span className={toneOf(now.averageResult)}>{signed(now.averageResult)}</span>
                <span className="block text-base font-normal text-muted">{old ? fill(t.before, { v: signed(old.averageResult) }) : t.noBefore}</span>
              </Fact>
            )}
            {costly && f.fix !== "costliest-mistake" && (
              <Fact name={t.mistake}>
                {mistakeNames[locale][costly.key as JournalMistake]}
                <span className="block text-base font-normal text-muted">{fill(t.mistakeText, { wins: costly.wins, trades: costly.trades, from: day(basis.from) })}</span>
              </Fact>
            )}
            <Fact name={t.noStop}>{f.withoutStop}</Fact>
            {f.fees !== null && (
              <Fact name={t.fees}>
                {rupees(f.fees)}
                {f.feesShare !== null && <span className="block text-base font-normal text-muted">{fill(t.feesShare, { share: percent(f.feesShare) })}</span>}
              </Fact>
            )}
          </dl>
          <p className="mt-6 max-w-[62ch] text-base text-muted">{fill(t.basis, { trades: basis.trades, from: day(basis.from), to: day(basis.to) })}</p>
        </details>
      )}
    </article>
  );
}

/** Seven places, one for each day. Every trade that closed is a block above or below zero. */
function Days({ trades, t }: { trades: DayTrade[] | null; t: Words }) {
  const input = useMemo(() => ({ trades: (trades ?? []).map((x) => ({ id: x.id, result: x.result, groups: [x.day] })), piles: 7, hot: -1, ghost: null }), [trades]);
  const sums = t.days.map((_, d) => (trades ?? []).filter((x) => x.day === d));
  return (
    <>
      <GlowScene load={loadTrades} input={input} max={700} className="sunday-scene">
        {t.days.map((name, d) => (
          <span key={name} data-pin={`pile-${d}`} className={`num picture-pile text-center ${sums[d].length ? "" : "text-muted"}`}>
            {name}
          </span>
        ))}
      </GlowScene>
      <ul className="sr-only">
        {t.days.map((name, d) => sums[d].length > 0 && <li key={name}>{`${name}: ${sums[d].map((x) => signed(x.result)).join(", ")}`}</li>)}
      </ul>
    </>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-6 border-t border-rule pt-2">
      <dt>{name}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}
