"use client";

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
import { mistakeNames, one, signed, toneOf } from "./words";

const loadTrades = () => import("@/components/account/glow/trades").then((m) => m.default);

const copy = {
  en: {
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
    trades: "Closed trades",
    won: "Won",
    average: "Average result",
    before: "Week before: {v}",
    noBefore: "Nothing closed the week before",
    empty: "No real trade closed in this week. Not trading is allowed too.",
    fixTitle: "One thing to fix",
    worked: "What worked",
    workedText: "{trades} trades, {average} on average",
    noWorked: "No setup with three trades or more made money yet.",
    mistake: "Your most expensive mistake",
    mistakeText: "{trades} trades with this written on them. Added up: {total}",
    noMistake: "No mistake you wrote down lost money.",
    numbers: "The numbers behind it",
    win: "Average win",
    loss: "Average loss",
    noStop: "Trades without a stop",
    fees: "Fees",
    feesShare: "{share} of what your winners made",
    basis: "Findings use your {trades} real trades closed from {from} to {to}. One week alone is too few to judge.",
    few: "The week above is counted. What it means has to wait.",
    fix: {
      "use-a-stop": ["Put a stop on every trade", "{n} of your {trades} trades had none. Before you press buy, know the price where you are wrong."],
      "costliest-mistake": ["Stop this one: {mistake}", "It cost you more than any other habit. Write it on paper and read it before each trade next week."],
      "losses-too-big": ["Make your losses smaller", "You lose {loss} on average and win {win}. Close at the stop you planned, not later."],
      "fees-too-high": ["Trade less often", "Fees ate {share} of what your winning trades made. Skip the setups you are unsure about."],
      "keep-going": ["Change nothing", "No habit stands out as costly. Do the same next week, with the same size."],
    } satisfies Record<WeeklyFix, [string, string]>,
    lesson: "Read the lesson",
    made: "Made-up trades",
  },
  hinglish: {
    back: "Aapka journal",
    days: ["Som", "Mangal", "Budh", "Guru", "Shukra", "Shani", "Ravi"],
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
    trades: "Band trades",
    won: "Jeete",
    average: "Average result",
    before: "Pichle hafte: {v}",
    noBefore: "Pichle hafte kuch band nahi hua",
    empty: "Is hafte koi asli trade band nahi hua. Trade na karna bhi theek hai.",
    fixTitle: "Theek karne ki ek cheez",
    worked: "Kya chala",
    workedText: "{trades} trades, average {average}",
    noWorked: "Teen ya zyada trade wale kisi setup ne abhi paisa nahi banaya.",
    mistake: "Sabse mehngi galti",
    mistakeText: "{trades} trades par yeh likha hai. Total: {total}",
    noMistake: "Jo galtiyan likhi, unse loss nahi hua.",
    numbers: "Iske peeche ke numbers",
    win: "Average jeet",
    loss: "Average loss",
    noStop: "Bina stop ke trades",
    fees: "Fees",
    feesShare: "Jeete hue trades ki kamaai ka {share}",
    basis: "Yeh baatein {from} se {to} tak band hue aapke {trades} asli trades se nikli hain. Sirf ek hafta kam hota hai.",
    few: "Upar wala hafta gin liya hai. Uska matlab nikaalne ke liye rukna padega.",
    fix: {
      "use-a-stop": ["Har trade par stop lagao", "{trades} mein se {n} trades par stop nahi tha. Buy dabane se pehle pata ho ki kis price par aap galat ho."],
      "costliest-mistake": ["Bas yeh ek band karo: {mistake}", "Is aadat ne sabse zyada paisa khaya. Kaagaz par likho aur agle hafte har trade se pehle padho."],
      "losses-too-big": ["Loss chhote karo", "Average loss {loss} hai aur jeet {win}. Jo stop socha tha wahin band karo, baad mein nahi."],
      "fees-too-high": ["Kam trade karo", "Jeete hue trades ki kamaai ka {share} fees kha gayi. Jis setup par doubt ho, chhod do."],
      "keep-going": ["Kuch mat badlo", "Koi aadat mehngi nahi dikh rahi. Agle hafte bhi yahi karo, same size mein."],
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

export function Weekly({ locale, title, sub, tooFew }: { locale: Locale; title: string; sub: string; tooFew: string }) {
  const t = copy[locale];
  const { signedIn, pro } = accountStore.use();
  const signIn = useSignInLink(locale);
  return (
    <>
      <Link href={href(locale, "/journal")} className="link inline-flex min-h-11 items-center">
        {t.back}
      </Link>
      <h1 className="journal-title mt-2">{title}</h1>
      <p className="lead mt-5 max-w-[50ch]">{sub}</p>
      <div className="mt-10">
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
  const mistake = f?.costliestMistake ? mistakeNames[locale][f.costliestMistake.key as JournalMistake] : "";
  const values = {
    n: f?.withoutStop ?? 0,
    trades: basis.trades,
    mistake,
    loss: percent(Math.abs(f?.averageLoss ?? 0), 2),
    win: percent(f?.averageWin ?? 0, 2),
    share: percent(f?.feesShare ?? 0),
  };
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
              {fill(t.fix[f.fix][0], values)}
            </p>
            <p className="arrive lead mt-4 max-w-[52ch]" style={{ "--i": 2 } as React.CSSProperties}>
              {fill(t.fix[f.fix][1], values)}
            </p>
            <Link href={href(locale, `/academy/${lessons[f.fix]}`)} className="link mt-2 inline-flex min-h-11 items-center">
              {t.lesson}
            </Link>
          </>
        ) : (
          <>
            <p className="arrive display sunday-word">{t.waiting}</p>
            <div aria-hidden className="mt-6 grid max-w-md grid-cols-10 gap-2">
              {Array.from({ length: basis.needed }, (_, i) => (
                <span key={i} className={`h-12 ${i < basis.trades ? "bg-gold" : "shadow-[inset_0_0_0_1px_rgb(255_255_255/0.3)]"}`} />
              ))}
            </div>
            <p className="mt-5 text-xl font-semibold">{fill(tooFew, { count: basis.trades })}</p>
            {now && <p className="mt-2 text-muted">{t.few}</p>}
          </>
        )}
      </div>

      {now ? (
        <>
          <Days key={week.from} trades={trades} t={t} />
          <dl className="sunday-facts num">
            <Fact name={t.trades}>{now.trades}</Fact>
            <Fact name={t.won}>{now.wins}</Fact>
            <div className="max-md:col-span-2">
              <Fact name={t.average} className={toneOf(now.averageResult)}>
                {signed(now.averageResult)}
              </Fact>
              <p className="mt-1 text-base text-muted">{old ? fill(t.before, { v: signed(old.averageResult) }) : t.noBefore}</p>
            </div>
          </dl>
        </>
      ) : (
        <div className="sunday-part">
          <p className="display text-3xl">{t.quiet}</p>
          <p className="lead mt-2">{t.empty}</p>
        </div>
      )}

      {f && (
        <>
          <div className="sunday-pair">
            <section>
              <h3 className="text-xl">{t.worked}</h3>
              {f.worked ? (
                <>
                  <p className="display mt-2 break-words text-3xl text-up">{f.worked.key}</p>
                  <p className="num mt-1">{one(fill(t.workedText, { trades: f.worked.trades, average: signed(f.worked.averageResult) }))}</p>
                </>
              ) : (
                <p className="mt-2">{t.noWorked}</p>
              )}
            </section>
            <section>
              <h3 className="text-xl">{t.mistake}</h3>
              {f.costliestMistake ? (
                <>
                  <p className="display mt-2 text-3xl text-[var(--down-text)]">{mistake}</p>
                  <p className="num mt-1">{one(fill(t.mistakeText, { trades: f.costliestMistake.trades, total: signed(f.costliestMistake.totalResult) }))}</p>
                </>
              ) : (
                <p className="mt-2">{t.noMistake}</p>
              )}
            </section>
          </div>
          <section className="sunday-part num">
            <h3 className="text-xl">{t.numbers}</h3>
            <div className="mt-4 grid gap-3">
              {([[t.win, f.averageWin, "bg-up"], [t.loss, f.averageLoss, "bg-down"]] as const).map(
                ([name, v, colour]) =>
                  v !== null && (
                    <div key={name} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3">
                      <span>{name}</span>
                      <span className={`h-6 ${colour}`} style={{ width: `${(Math.abs(v) / max) * 100}%` }} />
                      <strong className="text-right">{signed(v)}</strong>
                    </div>
                  ),
              )}
            </div>
            <p className="mt-4">
              {t.noStop}: <strong>{f.withoutStop}</strong>
            </p>
            {f.fees !== null && (
              <p className="mt-1">
                {t.fees}: <strong>{rupees(f.fees)}</strong>
                {f.feesShare !== null && <span className="text-muted"> ({fill(t.feesShare, { share: percent(f.feesShare) })})</span>}
              </p>
            )}
            <p className="mt-6 max-w-[62ch] text-base text-muted">{fill(t.basis, { trades: basis.trades, from: day(basis.from), to: day(basis.to) })}</p>
          </section>
        </>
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

function Fact({ name, className = "", children }: { name: string; className?: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-base text-muted">{name}</dt>
      <dd className={`display text-4xl leading-none md:text-5xl ${className}`}>{children}</dd>
    </div>
  );
}
