"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useDone } from "@/components/academy/climb";
import { NumberField } from "@/components/tools/field";
import type { AlertSettingsResponse, JournalResponse, Locale, PaperResponse, RiskSettings, RiskSettingsResponse, SessionResponse } from "@/lib/contracts";
import { deleteAccount, getSession, getTickers, readAccount, saveAlerts, saveRisk, signOut, signOutEverywhere } from "@/lib/ui/api";
import { openProfit } from "@/lib/paper/account";
import type { LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { readNumber } from "@/lib/ui/money";
import { visibleStreak } from "@/lib/ui/progress";
import { useRemote } from "@/lib/ui/remote";
import { accountStore, progressStore, useIndiaToday } from "@/lib/ui/store";
import "./account.css";
import { LessonPath } from "./lesson-path";
import { OwnChart } from "./own-chart";
import { ProLock } from "./pro-lock";

const copy = {
  en: {
    title: "Your account",
    hello: "Start with lesson 1.",
    climbed: "{n} of 40 lessons done.",
    all: "All 40 lessons done.",
    signedOutTitle: "Your place is kept here.",
    onPhone: "{n} lessons done on this device. Sign in and they move into your account.",
    onPhoneOne: "1 lesson done on this device. Sign in and it moves into your account.",
    nextUp: "Next lesson",
    here: "Carry on here",
    up: "expected up",
    down: "expected down",
    lesson: "Lesson {n}",
    minutes: "{n} min",
    allDone: "Read any lesson again",
    keeps: "What your account keeps",
    keep: [
      ["Your lessons", "Where you stopped, and what comes next."],
      ["Your practice trades", "Virtual money, real prices, the same on every device."],
      ["Your journal", "Every trade you write down, wins and losses."],
      ["Your settings", "And a button to download or delete everything."],
    ],
    paper: "Practice with pretend money",
    paperOpen: "Running",
    paperNone: "Try a trade at real prices without risking a rupee.",
    paperGo: "Open practice",
    waits: "Not started yet",
    atStop: "{n} USDT now",
    more: "and {n} more",
    journal: "Your trade journal",
    journalNone: "Write down your trades and see which habit costs you money.",
    journalCount: "{n} trades",
    journalCountOne: "1 trade",
    journalGo: "Open your journal",
    lastTrades: "Your latest trades. Green made money, red lost money.",
    settings: "Settings",
    settingsText: "Change your trade settings, emails and account.",
    privacy: "Privacy page",
    out: "You are signed out",
    outText: "Sign in to see your progress, plan and settings on any device. Lessons and tools work without an account.",
    signIn: "Sign in",
    loading: "Loading your account",
    offline: "We could not reach your account. Check your internet. This page tries again when you are back online.",
    again: "Try again",
    plan: "Plan",
    free: "Free",
    freeText: "32 lessons, every pattern and every calculator.",
    pro: "PRO",
    proText: "Everything on the site is open for you.",
    seePro: "See what PRO includes",
    carry: "Go to lesson {n}",
    streak: "Learning days in a row",
    risk: "Your trading numbers",
    riskText: "Save them once and every calculator on the site fills itself in.",
    size: "Money you trade with",
    share: "Most you risk on one trade",
    fees: "Fees, in and out together",
    lev: "Borrowed money (leverage)",
    levHint: "1 means you borrow nothing.",
    save: "Save settings",
    clear: "Remove them",
    saved: "Saved to your account.",
    removed: "Removed.",
    failed: "That was not saved. Check your internet and try again.",
    check: "Check the numbers: an account above 0, risk up to 100%, fees up to 10%, leverage from 1 to 200.",
    bad: "Write a number, like 50,000",
    alerts: "Signal emails",
    alertsText: "One email when a signal opens, hits a target or closes. They can arrive late, so keep your stop on the exchange.",
    alertsOn: "Email me about signals",
    lang: "Language of the emails",
    mail: "TP1 hit: BTC long",
    mailText: "Half closed at 61,200. Stop moved to entry, 60,000.",
    removeText: "Your account and everything in it goes, for good. Our privacy page lists the few records that stay longer.",
    data: "Your data",
    dataText: "Your account data in one file: progress, journal, paper trades and settings.",
    download: "Download my data",
    leave: "Sign out",
    leaveAll: "Sign out on all devices",
    leaveText: "Signing out clears your progress from this device. It stays in your account.",
    remove: "Delete my account",
    removeAsk: "This deletes your account, lessons, streak, journal and waiting list entries. It cannot be undone. Backup copies are replaced within about two weeks. Our security log keeps scrambled entries, without your name or email, for up to one year.",
    yes: "Yes, delete my account",
    stay: "Keep my account",
    gone: "Your account is deleted.",
  },
  hinglish: {
    title: "Aapka account",
    hello: "Lesson 1 se shuru karo.",
    climbed: "40 mein se {n} lesson ho gaye.",
    all: "Poore 40 lesson ho gaye.",
    signedOutTitle: "Aapki jagah yahan rehti hai.",
    onPhone: "Is device par {n} lesson ho chuke hain. Sign in karo, account mein aa jaayenge.",
    onPhoneOne: "Is device par 1 lesson ho chuka hai. Sign in karo, account mein aa jaayega.",
    nextUp: "Agla lesson",
    here: "Yahan se aage",
    up: "upar jaane ki ummeed",
    down: "neeche jaane ki ummeed",
    lesson: "Lesson {n}",
    minutes: "{n} min",
    allDone: "Koi bhi lesson phir se padho",
    keeps: "Account mein kya rehta hai",
    keep: [
      ["Aapke lessons", "Kahan ruke the, aur aage kya hai."],
      ["Aapke practice trades", "Nakli paisa, asli price, har device par ek jaisa."],
      ["Aapka journal", "Har trade jo aap likhte ho, jeet bhi, loss bhi."],
      ["Aapki settings", "Aur sab kuch download ya delete karne ka button."],
    ],
    paper: "Nakli paise se practice",
    paperOpen: "Chal raha hai",
    paperNone: "Asli price par trade karke dekho, ek rupaya bhi risk nahi.",
    paperGo: "Practice kholo",
    waits: "Abhi shuru nahi hua",
    atStop: "Abhi {n} USDT",
    more: "aur {n}",
    journal: "Aapka trade journal",
    journalNone: "Apne trades likho aur dekho kaunsi aadat paisa kha rahi hai.",
    journalCount: "{n} trades",
    journalCountOne: "1 trade",
    journalGo: "Apna journal kholo",
    lastTrades: "Aapke naye trades. Green mein kamaaya, red mein gaya.",
    settings: "Settings",
    settingsText: "Trade settings, emails aur account yahan badlo.",
    privacy: "Privacy page",
    out: "Aap sign in nahi ho",
    outText: "Sign in karo, phir progress, plan aur settings har device par dikhenge. Lessons aur tools bina account ke bhi chalte hain.",
    signIn: "Sign in karo",
    loading: "Account khul raha hai",
    offline: "Account tak nahi pahunch paaye. Internet check karo. Online aate hi yeh page phir try karega.",
    again: "Phir se try karo",
    plan: "Plan",
    free: "Free",
    freeText: "32 lessons, saare patterns aur saare calculators.",
    pro: "PRO",
    proText: "Site ki har cheez aapke liye khuli hai.",
    seePro: "Dekho PRO mein kya hai",
    carry: "Lesson {n} par jao",
    streak: "Lagataar seekhne ke din",
    risk: "Aapke trading numbers",
    riskText: "Ek baar save karo, phir har calculator apne aap bhar jaata hai.",
    size: "Trading ka kul paisa",
    share: "Ek trade par zyada se zyada risk",
    fees: "Fees, aana aur jaana dono",
    lev: "Udhaar ka paisa (leverage)",
    levHint: "1 matlab kuch udhaar nahi.",
    save: "Settings save karo",
    clear: "Hata do",
    saved: "Account mein save ho gaya.",
    removed: "Hata diya.",
    failed: "Save nahi hua. Internet check karo aur phir try karo.",
    check: "Numbers dekho: account 0 se upar, risk 100% tak, fees 10% tak, leverage 1 se 200.",
    bad: "Number likho, jaise 50,000",
    alerts: "Signal emails",
    alertsText: "Signal khule, target lage ya band ho, toh ek email. Email late aa sakta hai, isliye stop exchange par hi rakho.",
    alertsOn: "Signals ke email bhejo",
    lang: "Email ki bhasha",
    mail: "TP1 hit: BTC long",
    mailText: "Aadha 61,200 par band. Stop ab entry par, 60,000.",
    removeText: "Account aur uske andar ka sab kuch hamesha ke liye hat jaata hai. Kuch record thodi der aur rehte hain, privacy page par likha hai.",
    data: "Aapka data",
    dataText: "Aapka account data ek file mein: progress, journal, paper trade aur settings.",
    download: "Mera data download karo",
    leave: "Sign out karo",
    leaveAll: "Har device se sign out karo",
    leaveText: "Sign out karne par is device se progress hat jaayegi. Account mein rahegi.",
    remove: "Mera account delete karo",
    removeAsk: "Isse account, lessons, streak, journal aur waiting list entries sab delete ho jaayega. Wapas nahi aayega. Backup copy lagbhag do hafte mein badal jaati hai. Security log mein chhupi hui entry, bina naam ya email ke, ek saal tak reh sakti hai.",
    yes: "Haan, mera account delete karo",
    stay: "Account rehne do",
    gone: "Aapka account delete ho gaya.",
  },
};
type Words = (typeof copy)["en"];

export function AccountPage({ locale, levels }: { locale: Locale; levels: LevelCardData[] }) {
  const t = copy[locale];
  const { signedIn, pro } = accountStore.use();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [gone, setGone] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const done = useDone();
  const { streak } = progressStore.use();
  const today = useIndiaToday();

  useEffect(() => {
    let here = true;
    const load = () =>
      getSession().then(
        (s) => {
          if (!here) return;
          setSession(s);
          setFailed(false);
        },
        () => here && setFailed(true),
      );
    void load();
    window.addEventListener("online", load);
    return () => {
      here = false;
      window.removeEventListener("online", load);
    };
  }, [attempt]);

  // This device knows who was signed in and which lessons are done, so the top of the page does not wait. All the rest does.
  if (!session && (!signedIn || failed))
    return (
      <div className="shell min-h-[92svh] pt-28 md:pt-40" role="status">
        <h1 className="base-title"><Title>{t.title}</Title></h1>
        <p className="lead mt-6 max-w-[48ch]">{failed ? t.offline : t.loading}</p>
        {failed && (
          <button type="button" className="btn btn-solid mt-6" onClick={() => setAttempt(attempt + 1)}>
            {t.again}
          </button>
        )}
      </div>
    );
  const inside = signedIn && session?.signedIn !== false;
  const all = levels.flatMap((l) => l.lessons);
  const next = all.find((l) => l.href && (pro || !l.pro) && !done.has(l.slug));
  const count = all.filter((l) => done.has(l.slug)).length;
  const days = today ? visibleStreak(streak, today) : 0;
  const at = next ? all.indexOf(next) : -1;
  const scene = (
    <LessonPath
      side="right"
      done={all.map((l) => done.has(l.slug))}
      next={at}
      heat={0.5}
      first={fill(t.lesson, { n: 1 })}
      last={fill(t.lesson, { n: all.length })}
      here={t.here}
      names={all.map((l) => `${l.order}. ${l.title}`)}
    />
  );

  if (!inside)
    return (
      <>
        <section className="base">
          {scene}
          <div className="shell base-in">
            <div className="base-words arrive">
              <p className="eyebrow">{gone ? t.title : t.out}</p>
              <h1 className="base-title mt-3"><Title>{gone ? t.gone : t.signedOutTitle}</Title></h1>
              <div aria-hidden className="base-gap" />
              {!gone && <p className="lead mt-6 max-w-[40ch]">{t.outText}</p>}
              {!gone && count > 0 && <p className="num mt-4 max-w-[44ch] font-semibold text-gold">{count === 1 ? t.onPhoneOne : fill(t.onPhone, { n: count })}</p>}
              <Link href={`${href(locale, "/sign-in")}?next=${encodeURIComponent(href(locale, "/account"))}`} className="btn btn-solid mt-7">
                {t.signIn}
              </Link>
            </div>
          </div>
        </section>
        <section className="shell pb-24 pt-10">
          <h2 className="part-title">{t.keeps}</h2>
          <ul className="mt-6 grid gap-x-14 md:grid-cols-2">
            {t.keep.map(([name, text]) => (
              <li key={name} className="border-t border-rule py-5">
                <h3>{name}</h3>
                <p className="mt-1.5 text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </>
    );

  return (
    <>
      <section className="base">
        {scene}
        <div className="shell base-in">
          <div className="base-words arrive">
            <p className="eyebrow">{t.title}</p>
            <h1 className="base-title num mt-3"><Title>{count === 0 ? t.hello : count === all.length ? t.all : fill(t.climbed, { n: count, left: all.length - count })}</Title></h1>
            <p className="mt-4 break-all text-lg text-muted">{session?.email ?? t.loading}</p>
            <div aria-hidden className="base-gap" />
            {next?.href ? (
              <div className="mt-7">
                <p className="num font-semibold text-gold">
                  {t.nextUp}, {fill(t.minutes, { n: next.minutes })}
                </p>
                <h2 className="base-next mt-1">{next.title}</h2>
                <p className="mt-2 max-w-[44ch] text-lg">{next.promise}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <Link href={next.href} className="btn btn-solid num">
                    {fill(t.carry, { n: next.order })}
                  </Link>
                </div>
              </div>
            ) : (
              <Link href={href(locale, "/academy")} className="btn btn-solid mt-7">
                {t.allDone}
              </Link>
            )}
            {days > 0 && (
              <p className="num mt-6 text-muted">
                {t.streak}: {days}
              </p>
            )}
          </div>
        </div>
      </section>

      {session ? (
        <div className="shell pb-24">
          <div className="desk-grid">
            <Practice locale={locale} t={t} />
            <Diary locale={locale} t={t} />
            <section className="desk-tile lg:col-span-2" data-room={session.pro ? "pro" : undefined}>
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
                <div>
                  <h2 className="text-lg font-semibold text-muted">{t.plan}</h2>
                  <p className={`display mt-1 text-5xl ${session.pro ? "fire-text" : ""}`}>{session.pro ? t.pro : t.free}</p>
                </div>
                <p className="max-w-[46ch] flex-1 basis-72 text-lg">{session.pro ? t.proText : t.freeText}</p>
                {!session.pro && (
                  <Link href={href(locale, "/pro")} className="link inline-flex min-h-11 items-center">
                    {t.seePro}
                  </Link>
                )}
              </div>
            </section>
          </div>

          <h2 className="part-title mt-24">{t.settings}</h2>
          <p className="mt-2 text-muted">{t.settingsText}</p>
          <div className="calm mt-8">
            {([[t.risk, t.riskText, Risk], [t.alerts, t.alertsText, Alerts]] as const).map(([name, text, Part]) => (
              <details key={name} className="calm-open">
                <summary>
                  <span className="display text-2xl">{name}</span>
                  <span className="mt-1.5 block max-w-[60ch] text-muted">{text}</span>
                </summary>
                <Part locale={locale} t={t} />
              </details>
            ))}
          </div>
          <Leave locale={locale} t={t} onGone={() => setGone(true)} />
        </div>
      ) : (
        <div className="min-h-svh" />
      )}
    </>
  );
}

const usdt = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Practice({ locale, t }: { locale: Locale; t: Words }) {
  const { data, failed, reload } = useRemote<PaperResponse>(readAccount.paper);
  const [prices, setPrices] = useState<Map<string, number>>(new Map());
  const running = data?.account.active.length ?? 0;
  useEffect(() => {
    if (!running) return;
    // From our own server. Old prices are not shown as today's.
    getTickers().then(
      (r) => !r.stale && setPrices(new Map(r.tickers.map((x) => [x.symbol, x.price]))),
      () => {},
    );
  }, [running]);
  if (!data) return <div className="desk-tile" data-room="signals"><Waiting title={t.paper} failed={failed} t={t} again={reload} /></div>;
  const { active } = data.account;
  return (
    <section className="desk-tile flex flex-col" data-room="signals">
      <h2 className="part-title">{t.paper}</h2>
      {active.length === 0 ? (
        <p className="mt-3 max-w-[44ch] text-lg">{t.paperNone}</p>
      ) : (
        <ul className="num mt-4">
          {active.slice(0, 3).map((x) => {
            const price = prices.get(x.symbol);
            const now = x.status === "open" && price ? openProfit(x, price) : null;
            return (
              <li key={x.id} className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-rule py-3">
                <span className="text-lg font-semibold">
                  {x.symbol.replace(/USDT$/, "")} <span className="font-normal text-muted">{x.side === "long" ? t.up : t.down}</span>
                </span>
                <span className={`text-right font-semibold ${now === null ? "text-muted" : now > 0 ? "text-up" : now < 0 ? "text-[var(--down-text)]" : ""}`}>{x.status === "pending" ? t.waits : now === null ? t.paperOpen : fill(t.atStop, { n: usdt(now) })}</span>
              </li>
            );
          })}
        </ul>
      )}
      {active.length > 3 && <p className="num mt-2 text-muted">{fill(t.more, { n: active.length - 3 })}</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 pt-4">
        <Link href={href(locale, "/paper-trading")} className="link inline-flex min-h-11 items-center">
          {t.paperGo}
        </Link>
      </div>
    </section>
  );
}

function Diary({ locale, t }: { locale: Locale; t: Words }) {
  const { data, failed, reload } = useRemote<JournalResponse>(readAccount.journal);
  if (!data) return <div className="desk-tile"><Waiting title={t.journal} failed={failed} t={t} again={reload} /></div>;
  return (
    <section className="desk-tile flex flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="part-title">{t.journal}</h2>
        {data.total > 0 && <p className="num text-muted">{data.total === 1 ? t.journalCountOne : fill(t.journalCount, { n: data.total })}</p>}
      </div>
      {data.total === 0 ? (
        <p className="mt-3 max-w-[40ch] text-lg">{t.journalNone}</p>
      ) : (
        <div className="mt-5">
          <OwnChart trades={data.trades} label={t.lastTrades} />
          <p className="mt-3 text-base text-muted">{t.lastTrades}</p>
        </div>
      )}
      <Link href={href(locale, "/journal")} className="link mt-auto inline-flex min-h-11 items-center self-start pt-4">
        {t.journalGo}
      </Link>
    </section>
  );
}

function Risk({ locale, t }: { locale: Locale; t: Words }) {
  const { data, failed, reload, set } = useRemote<RiskSettingsResponse>(readAccount.risk);
  if (!data) return <Waiting title={t.risk} failed={failed} t={t} again={reload} />;
  if (!data.available) return (
      <ProLock locale={locale} title={t.risk} text={t.riskText}>
        <dl className="num grid grid-cols-2 gap-x-6 gap-y-3">
          <Shown name={t.size} value="₹50,000" />
          <Shown name={t.share} value="1%" />
          <Shown name={t.fees} value="0.3%" />
          <Shown name={t.lev} value="2x" />
        </dl>
        <p className="mt-3"><span className="tag tag-example">Example</span></p>
      </ProLock>
    );
  // A new key restarts the form when another device has changed the numbers.
  return <RiskForm key={JSON.stringify(data.settings)} start={data.settings} t={t} onSaved={set} />;
}

function RiskForm({ start, t, onSaved }: { start: RiskSettings | null; t: Words; onSaved: (r: RiskSettingsResponse) => void }) {
  const plain = (n: number) => String(Math.round(n * 1e6) / 1e6);
  const [size, setSize] = useState(start ? start.accountSize.toLocaleString("en-IN") : "");
  const [share, setShare] = useState(start ? plain(start.riskPerTrade * 100) : "1");
  const [fees, setFees] = useState(start ? plain(start.feesRate * 100) : "0.3");
  const [lev, setLev] = useState(start ? String(start.leverage) : "1");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (settings: RiskSettings | null) => {
    setBusy(true);
    try {
      onSaved(await saveRisk(settings));
      setNote(settings ? t.saved : t.removed);
    } catch {
      setNote(t.failed);
    }
    setBusy(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { accountSize: readNumber(size), riskPerTrade: readNumber(share) / 100, feesRate: readNumber(fees) / 100, leverage: Math.round(readNumber(lev)) };
    const fine = next.accountSize > 0 && next.riskPerTrade > 0 && next.riskPerTrade <= 1 && next.feesRate >= 0 && next.feesRate <= 0.1 && next.leverage >= 1 && next.leverage <= 200;
    if (!fine) return setNote(t.check);
    void send(next);
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <NumberField label={t.size} value={size} onChange={setSize} prefix="₹" invalid={t.bad} />
        <NumberField label={t.share} value={share} onChange={setShare} suffix="%" invalid={t.bad} />
        <NumberField label={t.fees} value={fees} onChange={setFees} suffix="%" invalid={t.bad} />
        <NumberField label={t.lev} value={lev} onChange={setLev} suffix="x" hint={t.levHint} invalid={t.bad} />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={busy} className="btn btn-solid">
          {t.save}
        </button>
        {start && (
          <button type="button" disabled={busy} className="link min-h-11" onClick={() => void send(null)}>
            {t.clear}
          </button>
        )}
      </div>
      <p role="status" className="mt-3 min-h-7 font-semibold">
        {note}
      </p>
    </form>
  );
}

function Alerts({ locale, t }: { locale: Locale; t: Words }) {
  const { data, failed, reload, set } = useRemote<AlertSettingsResponse>(readAccount.alerts);
  const [note, setNote] = useState("");
  if (!data) return <Waiting title={t.alerts} failed={failed} t={t} again={reload} />;
  if (!data.available) return (
      <ProLock locale={locale} title={t.alerts} text={t.alertsText}>
        <div className="num border-l-2 border-gold pl-4">
          <p className="font-semibold">{t.mail}</p>
          <p className="text-muted">{t.mailText}</p>
        </div>
        <p className="mt-3"><span className="tag tag-example">Example</span></p>
      </ProLock>
    );
  const send = async (signalEmails: boolean, lang: Locale) => {
    // The box moves at once, and goes back if the account did not take it.
    set({ ...data, signalEmails, locale: lang });
    setNote("");
    try {
      set(await saveAlerts({ signalEmails, locale: lang }));
      setNote(t.saved);
    } catch {
      set(data);
      setNote(t.failed);
    }
  };
  return (
    <section>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-lg font-semibold">
        <input type="checkbox" checked={data.signalEmails} onChange={(e) => void send(e.target.checked, data.signalEmails ? data.locale : locale)} className="size-6 accent-gold" />
        {t.alertsOn}
      </label>
      {data.signalEmails && (
        <fieldset className="mt-4">
          <legend className="font-semibold">{t.lang}</legend>
          <div className="mt-2 flex gap-2">
            {(["en", "hinglish"] as const).map((l) => (
              <button key={l} type="button" className="chip" aria-pressed={data.locale === l} onClick={() => void send(true, l)}>
                {l === "en" ? "English" : "Hinglish"}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p role="status" className="mt-3 min-h-7 font-semibold">
        {note}
      </p>
    </section>
  );
}

function Shown({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-base text-muted">{name}</dt>
      <dd className="text-xl font-semibold">{value}</dd>
    </div>
  );
}

function Waiting({ title, failed, t, again }: { title: string; failed: boolean; t: Words; again: () => void }) {
  return (
    <section role="status">
      <h2 className="part-title">{title}</h2>
      <p className="mt-3 text-muted">{failed ? t.offline : t.loading}</p>
      {failed && (
        <button type="button" className="link min-h-11" onClick={again}>
          {t.again}
        </button>
      )}
    </section>
  );
}

function Leave({ locale, t, onGone }: { locale: Locale; t: Words; onGone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const run = async (work: () => Promise<void>, after?: () => void) => {
    setBusy(true);
    setNote("");
    try {
      await work();
      after?.();
    } catch {
      setNote(t.failed);
      setBusy(false);
    }
  };
  return (
    <div className="calm-next">
      <section className="calm-row">
        <div>
          <h2 className="text-2xl">{t.data}</h2>
          <p className="mt-1.5 max-w-[60ch] text-muted">{t.dataText}</p>
        </div>
        <a href="/api/account/export" download="my-data.json" className="btn btn-line max-md:justify-self-start">
          {t.download}
        </a>
      </section>
      <section className="calm-row">
        <div>
          <h2 className="text-2xl">{t.leave}</h2>
          <p className="mt-1.5 max-w-[60ch] text-muted">{t.leaveText}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button type="button" disabled={busy} className="link min-h-11" onClick={() => void run(signOutEverywhere)}>
            {t.leaveAll}
          </button>
          <button type="button" disabled={busy} className="btn btn-line max-md:order-first" onClick={() => void run(signOut)}>
            {t.leave}
          </button>
        </div>
      </section>
      <section className="calm-row">
        <div>
          <h2 className="text-2xl">{t.remove}</h2>
          <p className={`mt-1.5 max-w-[60ch] ${asking ? "font-semibold" : "text-muted"}`} role={asking ? "alert" : undefined}>
            {asking ? t.removeAsk : t.removeText}
          </p>
          <Link href={href(locale, "/privacy")} className="link inline-flex min-h-11 items-center">
            {t.privacy}
          </Link>
        </div>
        {asking ? (
          <div className="grid gap-3">
            <button type="button" className="btn btn-line" onClick={() => setAsking(false)}>
              {t.stay}
            </button>
            <button type="button" disabled={busy} className="btn btn-down" onClick={() => void run(deleteAccount, onGone)}>
              {t.yes}
            </button>
          </div>
        ) : (
          <button type="button" className="link min-h-11 justify-self-start" onClick={() => setAsking(true)}>
            {t.remove}
          </button>
        )}
      </section>
      <p role="alert" className="mt-4 font-semibold">
        {note}
      </p>
    </div>
  );
}
