"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useDone } from "@/components/academy/climb";
import { NumberField } from "@/components/tools/field";
import type { AlertSettingsResponse, Locale, RiskSettings, RiskSettingsResponse, SessionResponse } from "@/lib/contracts";
import { deleteAccount, getSession, readAccount, saveAlerts, saveRisk, signOut, signOutEverywhere } from "@/lib/ui/api";
import type { LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { readNumber } from "@/lib/ui/money";
import { visibleStreak } from "@/lib/ui/progress";
import { useRemote } from "@/lib/ui/remote";
import { accountStore, progressStore, useIndiaToday } from "@/lib/ui/store";
import { SyncNote } from "./account-menu";
import { ProLock } from "./pro-lock";

const copy = {
  en: {
    title: "Your account",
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
    progress: "Lessons",
    done: "{n} of 40 lessons done",
    carry: "Go to lesson {n}",
    streak: "Streak",
    days: "{n} days",
    day: "1 day",
    streakText: "Best: {n}. Freeze days left: {f}.",
    noStreak: "Finish a lesson today and your streak starts.",
    risk: "Risk settings",
    riskText: "Saved once, then filled in on the calculators.",
    size: "Trading account",
    share: "Risk on one trade",
    fees: "Fees, in and out together",
    lev: "Leverage",
    levHint: "1 means none.",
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
    keep: "Keep my account",
    gone: "Your account is deleted.",
  },
  hinglish: {
    title: "Aapka account",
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
    progress: "Lessons",
    done: "40 mein se {n} lesson ho gaye",
    carry: "Lesson {n} par jao",
    streak: "Streak",
    days: "{n} din",
    day: "1 din",
    streakText: "Sabse lambi: {n}. Freeze days bache: {f}.",
    noStreak: "Aaj ek lesson poora karo, streak shuru ho jaayegi.",
    risk: "Risk settings",
    riskText: "Ek baar save karo, calculators mein apne aap bhar jaayega.",
    size: "Trading account",
    share: "Ek trade par risk",
    fees: "Fees, aana aur jaana dono",
    lev: "Leverage",
    levHint: "1 matlab leverage nahi.",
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
    keep: "Account rehne do",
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

  if (!session)
    return (
      <div className="min-h-[50svh]" role="status">
        <h1 className="lesson-title">{t.title}</h1>
        <p className="lead mt-6 max-w-[48ch]">{failed ? t.offline : t.loading}</p>
        {failed && (
          <button type="button" className="btn btn-solid mt-6" onClick={() => setAttempt(attempt + 1)}>
            {t.again}
          </button>
        )}
      </div>
    );
  if (!session.signedIn || !signedIn)
    return (
      <div className="min-h-[50svh]">
        <h1 className="lesson-title">{gone ? t.gone : t.out}</h1>
        {!gone && <p className="lead mt-6 max-w-[48ch]">{t.outText}</p>}
        <Link href={`${href(locale, "/sign-in")}?next=${encodeURIComponent(href(locale, "/account"))}`} className="btn btn-solid mt-8">
          {t.signIn}
        </Link>
      </div>
    );

  const next = levels.flatMap((l) => l.lessons).find((l) => l.href && (pro || !l.pro) && !done.has(l.slug));
  const days = today ? visibleStreak(streak, today) : 0;
  return (
    <div>
      <h1 className="lesson-title">{t.title}</h1>
      <p className="mt-4 break-all text-lg text-muted">{session.email}</p>
      <SyncNote locale={locale} />

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="part-title">{t.progress}</h2>
          <div className="mt-6 flex h-40 items-end gap-2" role="img" aria-label={fill(t.done, { n: done.size })}>
            {levels.map((l, i) => {
              const share = l.lessons.filter((x) => done.has(x.slug)).length / l.lessons.length;
              return (
                <span key={l.level} className="relative flex-1 bg-white/10 shadow-[inset_0_2px_0_rgb(255_255_255/0.45)]" style={{ height: `${36 + i * 9}%` }}>
                  <span className={`absolute inset-x-0 bottom-0 ${l.pro ? "bg-gold" : "bg-room"}`} style={{ height: `${share * 100}%` }} />
                </span>
              );
            })}
          </div>
          <p className="num mt-4 text-lg">{fill(t.done, { n: done.size })}</p>
          {next?.href && (
            <Link href={next.href} className="btn btn-solid mt-4">
              {fill(t.carry, { n: next.order })}
            </Link>
          )}
        </section>
        <div className="grid content-start gap-10">
          <section className={session.pro ? "gold-edge p-6" : ""}>
            <h2 className="text-xl text-muted">{t.plan}</h2>
            <p className={`display mt-1 text-5xl ${session.pro ? "text-gold" : ""}`}>{session.pro ? t.pro : t.free}</p>
            <p className="mt-2">{session.pro ? t.proText : t.freeText}</p>
            {!session.pro && (
              <Link href={href(locale, "/pro")} className="link mt-2 inline-flex min-h-11 items-center">
                {t.seePro}
              </Link>
            )}
          </section>
          <section>
            <h2 className="text-xl text-muted">{t.streak}</h2>
            <p className="display num mt-1 text-5xl">{days === 1 ? t.day : fill(t.days, { n: days })}</p>
            <p className="num mt-2 text-muted">{days ? fill(t.streakText, { n: streak.longestDays, f: streak.freezeDaysLeft }) : t.noStreak}</p>
          </section>
        </div>
      </div>

      <div className="mt-16 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <Risk locale={locale} t={t} />
        <Alerts locale={locale} t={t} />
      </div>

      <Leave t={t} onGone={() => setGone(true)} />
    </div>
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
      <h2 className="part-title">{t.risk}</h2>
      <p className="mt-2 text-muted">{t.riskText}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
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
      <h2 className="part-title">{t.alerts}</h2>
      <p className="mt-2 max-w-[56ch] text-muted">{t.alertsText}</p>
      <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 text-lg font-semibold">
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

function Leave({ t, onGone }: { t: Words; onGone: () => void }) {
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
    <section className="mt-16 border-t border-rule pt-10">
      <div className="grid gap-x-14 gap-y-10 md:grid-cols-3">
        <div>
          <h2 className="text-2xl">{t.data}</h2>
          <p className="mt-2 text-muted">{t.dataText}</p>
          <a href="/api/account/export" download="my-data.json" className="link mt-1 inline-flex min-h-11 items-center">
            {t.download}
          </a>
        </div>
        <div>
          <h2 className="text-2xl">{t.leave}</h2>
          <p className="mt-2 text-muted">{t.leaveText}</p>
          <button type="button" disabled={busy} className="btn btn-line mt-4" onClick={() => void run(signOut)}>
            {t.leave}
          </button>
          <button type="button" disabled={busy} className="link mt-2 block min-h-11" onClick={() => void run(signOutEverywhere)}>
            {t.leaveAll}
          </button>
        </div>
        <div>
          <h2 className="text-2xl">{t.remove}</h2>
          {asking ? (
            <>
              <p className="mt-2 font-semibold">{t.removeAsk}</p>
              <div className="mt-4 grid gap-3">
                <button type="button" disabled={busy} className="btn btn-down" onClick={() => void run(deleteAccount, onGone)}>
                  {t.yes}
                </button>
                <button type="button" className="btn btn-line" onClick={() => setAsking(false)}>
                  {t.keep}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-muted">{t.removeText}</p>
              <button type="button" className="link mt-1 min-h-11" onClick={() => setAsking(true)}>
                {t.remove}
              </button>
            </>
          )}
        </div>
      </div>
      <p role="alert" className="mt-4 font-semibold">
        {note}
      </p>
    </section>
  );
}
