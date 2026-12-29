"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SyncNote, useSignInLink } from "@/components/account/account-menu";
import { ProLock } from "@/components/account/pro-lock";
import { ExampleStats } from "./example";
import { NumberField } from "@/components/tools/field";
import type { JournalGroup, JournalMistake, JournalResponse, JournalStatsResponse, JournalTrade, JournalTradeInput, Locale } from "@/lib/contracts";
import { ApiFailure, deleteTrade, readAccount, saveTrade } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees, shortDate } from "@/lib/ui/i18n";
import { readNumber } from "@/lib/ui/money";
import { useRemote } from "@/lib/ui/remote";
import { accountStore, syncState } from "@/lib/ui/store";

const copy = {
  en: {
    signIn: "Sign in to start",
    signInText: "Your trades are saved in your account, so they are the same on every device. 20 real trades are free.",
    used: "{n} of {limit} free trades used",
    noLimit: "{n} trades",
    full: "Your 20 free trades are used. You can still read, change, delete and download all of them.",
    add: "Write down a trade",
    edit: "Change this trade",
    change: "Change",
    empty: "No trades yet. Write down the last one you remember, even the bad one.",
    loading: "Loading your trades",
    failedLoad: "We could not load your trades. Check your internet.",
    again: "Try again",
    more: "Show older trades",
    download: "Download as a file",
    market: "Market",
    marketHint: "Like BTC/USDT",
    side: "Direction",
    long: "Long",
    short: "Short",
    opened: "Opened",
    closed: "Closed",
    stillOpen: "Still open",
    entry: "Entry price",
    exit: "Exit price",
    stop: "Stop price",
    amount: "Trade size",
    fees: "All fees",
    setup: "Setup",
    setupHint: "Like bull flag",
    mistakes: "Anything go wrong?",
    note: "One line for later",
    save: "Save trade",
    cancel: "Cancel",
    remove: "Delete",
    removeAsk: "Delete for good?",
    need: "Fill in the market, the opening time and the entry price. A closed trade also needs a closing time and an exit price.",
    notSaved: "That was not saved. Your text is still here, so try again.",
    limit: "The free limit is reached, so this trade was not saved.",
    bad: "Write a number",
    paper: "Practice",
    open: "Open",
    stats: "What your trades say",
    statsText: "Results by setup, time and mistake, from your own trades.",
    views: { bySetup: "By setup", byHour: "By time", byMistake: "By mistake" },
    none: "Not written",
    group: "{trades} trades, {wins} won",
    few: "Two or three trades prove nothing. Look again after twenty.",
    noClosed: "Statistics start with your first closed trade.",
    average: "Average result",
    weekly: "Open the weekly review",
    m: { "no-plan": "No plan", "no-stop": "No stop", "moved-stop": "Moved the stop", "too-big": "Too big", "entered-late": "Entered late", "closed-early": "Closed early", "revenge-trade": "Revenge trade", other: "Other" },
  },
  hinglish: {
    signIn: "Shuru karne ke liye sign in karo",
    signInText: "Trades aapke account mein save hote hain, isliye har device par ek jaise. 20 asli trade free hain.",
    used: "{limit} mein se {n} free trade use hue",
    noLimit: "{n} trades",
    full: "Aapke 20 free trade ho gaye. Padhna, badalna, delete aur download ab bhi chalega.",
    add: "Ek trade likho",
    edit: "Is trade ko badlo",
    change: "Badlo",
    empty: "Abhi koi trade nahi. Jo aakhri yaad hai woh likho, bura wala bhi.",
    loading: "Trades aa rahe hain",
    failedLoad: "Trades nahi aa paaye. Internet check karo.",
    again: "Phir se try karo",
    more: "Purane trades dikhao",
    download: "File mein download karo",
    market: "Market",
    marketHint: "Jaise BTC/USDT",
    side: "Direction",
    long: "Long",
    short: "Short",
    opened: "Kab khola",
    closed: "Kab band kiya",
    stillOpen: "Abhi khula hai",
    entry: "Entry price",
    exit: "Exit price",
    stop: "Stop price",
    amount: "Trade ka size",
    fees: "Saari fees",
    setup: "Setup",
    setupHint: "Jaise bull flag",
    mistakes: "Kuch galat hua?",
    note: "Baad ke liye ek line",
    save: "Trade save karo",
    cancel: "Rehne do",
    remove: "Delete",
    removeAsk: "Hamesha ke liye delete?",
    need: "Market, kholne ka time aur entry price bharo. Band trade ke liye band hone ka time aur exit price bhi.",
    notSaved: "Save nahi hua. Jo likha hai woh yahin hai, phir try karo.",
    limit: "Free limit poori ho gayi, isliye yeh trade save nahi hua.",
    bad: "Number likho",
    paper: "Practice",
    open: "Khula",
    stats: "Aapke trades kya bolte hain",
    statsText: "Setup, time aur galti ke hisaab se result, aapke apne trades se.",
    views: { bySetup: "Setup se", byHour: "Time se", byMistake: "Galti se" },
    none: "Likha nahi",
    group: "{trades} trades, {wins} jeete",
    few: "Do teen trade se kuch saabit nahi hota. Bees ke baad phir dekho.",
    noClosed: "Pehla trade band hote hi statistics shuru honge.",
    average: "Average result",
    weekly: "Hafte ka review kholo",
    m: { "no-plan": "Plan nahi tha", "no-stop": "Stop nahi tha", "moved-stop": "Stop khiskaya", "too-big": "Size bada tha", "entered-late": "Late entry", "closed-early": "Jaldi band kiya", "revenge-trade": "Badla trade", other: "Kuch aur" },
  },
};
export const mistakeNames = { en: copy.en.m, hinglish: copy.hinglish.m };
type Words = (typeof copy)["en"];
/** "1 trade", not "1 trades". */
const one = (s: string) => s.replace(/^1 trades/, "1 trade");
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${percent(Math.abs(v), 2)}`;
const toneOf = (v: number) => (v > 0 ? "text-up" : v < 0 ? "text-[var(--down-text)]" : "");

export function Journal({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const { signedIn } = accountStore.use();
  const signIn = useSignInLink(locale);
  const journal = useRemote<JournalResponse>(readAccount.journal);
  const [form, setForm] = useState<{ id: string; trade?: JournalTrade } | null>(null);
  const [problem, setProblem] = useState("");
  const { data } = journal;

  if (!signedIn)
    return (
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-20">
        <div>
          <p className="lead">{t.signInText}</p>
          <Link href={signIn} className="btn btn-solid mt-6">
            {t.signIn}
          </Link>
        </div>
        <ExampleStats locale={locale} />
      </div>
    );
  if (!data)
    return (
      <div role="status">
        <p className="lead">{journal.failed ? t.failedLoad : t.loading}</p>
        {journal.failed && (
          <button type="button" className="btn btn-line mt-4" onClick={() => void journal.reload()}>
            {t.again}
          </button>
        )}
      </div>
    );

  const older = async () => {
    try {
      const page = await readAccount.journal(data.nextCursor);
      journal.set({ ...page, trades: [...data.trades, ...page.trades] });
    } catch {
      setProblem(t.failedLoad);
    }
  };
  const remove = async (id: string) => {
    syncState.set("saving");
    try {
      await deleteTrade(id);
      syncState.set("saved");
      await journal.reload();
    } catch {
      syncState.set("failed");
      setProblem(t.notSaved);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        {/* The id is made once per form, so a retry never saves the trade twice. */}
        <button type="button" disabled={!data.canAdd} className="btn btn-solid disabled:opacity-50" onClick={() => setForm({ id: crypto.randomUUID() })}>
          {t.add}
        </button>
        <p className="num">{data.limit === null ? one(fill(t.noLimit, { n: data.total })) : fill(t.used, { n: data.total, limit: data.limit })}</p>
        <a href="/api/journal/export" download="journal.csv" className="link inline-flex min-h-11 items-center">
          {t.download}
        </a>
        <SyncNote locale={locale} />
      </div>
      {!data.canAdd && <p className="mt-4 max-w-[60ch] font-semibold text-gold">{t.full}</p>}
      <p role="alert" className="font-semibold">
        {problem}
      </p>
      {form && (
        <TradeForm
          key={form.id}
          id={form.id}
          trade={form.trade}
          t={t}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            await journal.reload();
          }}
        />
      )}
      {data.trades.length === 0 && !form && <p className="lead mt-10 max-w-[44ch]">{t.empty}</p>}
      <ul className="mt-8">
        {data.trades.map((x) => (
          <Row key={x.id} x={x} t={t} onEdit={() => setForm({ id: x.id, trade: x })} onRemove={() => void remove(x.id)} />
        ))}
      </ul>
      {data.nextCursor && (
        <button type="button" className="btn btn-line mt-6" onClick={() => void older()}>
          {t.more}
        </button>
      )}
      <div className="mt-20">
        <Stats locale={locale} t={t} />
        <Link href={href(locale, "/journal/weekly-review")} className="link mt-8 inline-flex min-h-11 items-center text-lg">
          {t.weekly}
        </Link>
      </div>
    </div>
  );
}

function Row({ x, t, onEdit, onRemove }: { x: JournalTrade; t: Words; onEdit: () => void; onRemove: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="num grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-b border-rule py-4 md:grid-cols-[14rem_1fr_9rem_auto] md:items-center">
      <span className="font-semibold">
        {x.market} <span className="font-normal text-muted">{x.direction === "long" ? t.long : t.short}</span>
        {x.paper && <span className="tag tag-plain ml-2">{t.paper}</span>}
        <span className="block text-base font-normal text-muted">{shortDate(x.openedAt)}</span>
      </span>
      <span className="max-md:order-3 max-md:col-span-2">
        {x.entry} → {x.exit ?? t.open}
        <span className="block text-base text-muted">{[x.setup, ...x.mistakes.map((m) => t.m[m]), x.note].filter(Boolean).join(" · ")}</span>
      </span>
      <span className={`text-right text-lg font-semibold ${toneOf(x.result ?? 0)}`}>
        {x.result === null ? t.open : signed(x.result)}
        {x.resultAmount !== null && (
          <span className="block text-base">
            {x.resultAmount > 0 ? "+" : ""}
            {rupees(x.resultAmount)}
          </span>
        )}
      </span>
      <span className="flex gap-5 max-md:order-4 max-md:col-span-2">
        <button type="button" className="link min-h-11" onClick={onEdit}>
          {t.change}
        </button>
        <button type="button" className={`min-h-11 font-semibold ${asking ? "text-[var(--down-text)]" : "text-muted"}`} onClick={() => (asking ? onRemove() : setAsking(true))} onBlur={() => setAsking(false)}>
          {asking ? t.removeAsk : t.remove}
        </button>
      </span>
    </li>
  );
}

const localTime = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function TradeForm({ id, trade, t, onClose, onSaved }: { id: string; trade?: JournalTrade; t: Words; onClose: () => void; onSaved: () => Promise<void> }) {
  const [market, setMarket] = useState(trade?.market ?? "BTC/USDT");
  const [direction, setDirection] = useState(trade?.direction ?? "long");
  const [openedAt, setOpenedAt] = useState(() => localTime(trade?.openedAt));
  const [isOpen, setIsOpen] = useState(trade ? trade.closedAt === null : false);
  const [closedAt, setClosedAt] = useState(() => localTime(trade?.closedAt));
  const [n, setN] = useState({ entry: trade?.entry ?? "", exit: trade?.exit ?? "", stop: trade?.stop ?? "", amount: trade?.amount?.toLocaleString("en-IN") ?? "", fees: trade?.fees?.toString() ?? "" });
  const [setup, setSetup] = useState(trade?.setup ?? "");
  const [mistakes, setMistakes] = useState<JournalMistake[]>(trade?.mistakes ?? []);
  const [note, setNote] = useState(trade?.note ?? "");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (key: keyof typeof n, label: string, prefix?: string) => <NumberField label={label} prefix={prefix} value={n[key]} onChange={(v) => setN({ ...n, [key]: v })} invalid={t.bad} />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = (v: string) => (v.trim() && readNumber(v) > 0 ? v.replace(/[,\s]/g, "") : null);
    const money = (v: string) => (v.trim() && readNumber(v) >= 0 ? readNumber(v) : null);
    const entry = price(n.entry);
    const exit = isOpen ? null : price(n.exit);
    if (!market.trim() || !openedAt || !entry || (!isOpen && (!exit || !closedAt))) return setProblem(t.need);
    const amount = money(n.amount) || null;
    const body: JournalTradeInput = {
      market: market.trim().toUpperCase(),
      direction,
      openedAt: new Date(openedAt).toISOString(),
      closedAt: isOpen ? null : new Date(closedAt).toISOString(),
      entry,
      exit,
      stop: price(n.stop),
      amount,
      fees: amount === null ? null : money(n.fees),
      setup: setup.trim() || null,
      mistakes,
      note: note.trim() || null,
      signalId: trade?.signalId ?? null,
      ...(trade?.paper && { paper: true }),
    };
    setBusy(true);
    setProblem("");
    syncState.set("saving");
    try {
      await saveTrade(id, body);
      syncState.set("saved");
      await onSaved();
    } catch (error) {
      syncState.set("failed");
      const code = error instanceof ApiFailure ? error.code : "";
      setProblem(code === "LIMIT_REACHED" ? t.limit : code === "INVALID_REQUEST" ? t.need : t.notSaved);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 bg-[var(--night-2)] p-5 shadow-[inset_0_2px_0_var(--room)] md:p-8">
      <h2 className="part-title">{trade ? t.edit : t.add}</h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <label className="font-semibold">
          {t.market}
          <input className="field mt-1.5" maxLength={20} value={market} onChange={(e) => setMarket(e.target.value)} />
          <span className="mt-1.5 block text-base font-normal text-muted">{t.marketHint}</span>
        </label>
        <fieldset>
          <legend className="font-semibold">{t.side}</legend>
          <div className="mt-2.5 flex gap-2">
            {(["long", "short"] as const).map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={direction === d} onClick={() => setDirection(d)}>
                {t[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="font-semibold">
          {t.opened}
          <input type="datetime-local" className="field mt-1.5" value={openedAt} onChange={(e) => setOpenedAt(e.target.value)} />
        </label>
        {field("entry", t.entry)}
        {field("stop", t.stop)}
        <label className="flex min-h-11 items-center gap-3 self-end pb-2 font-semibold">
          <input type="checkbox" className="size-6 accent-gold" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
          {t.stillOpen}
        </label>
        {!isOpen && field("exit", t.exit)}
        {!isOpen && (
          <label className="font-semibold">
            {t.closed}
            <input type="datetime-local" className="field mt-1.5" value={closedAt} onChange={(e) => setClosedAt(e.target.value)} />
          </label>
        )}
        {field("amount", t.amount, "₹")}
        {field("fees", t.fees, "₹")}
        <label className="font-semibold">
          {t.setup}
          <input className="field mt-1.5" maxLength={60} value={setup} onChange={(e) => setSetup(e.target.value)} />
          <span className="mt-1.5 block text-base font-normal text-muted">{t.setupHint}</span>
        </label>
      </div>
      <fieldset className="mt-6">
        <legend className="font-semibold">{t.mistakes}</legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(Object.keys(t.m) as JournalMistake[]).map((m) => (
            <button key={m} type="button" className="chip" aria-pressed={mistakes.includes(m)} onClick={() => setMistakes(mistakes.includes(m) ? mistakes.filter((x) => x !== m) : [...mistakes, m])}>
              {t.m[m]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="mt-6 block font-semibold">
        {t.note}
        <textarea rows={2} maxLength={1000} className="field mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p role="alert" className="mt-4 font-semibold text-gold">
        {problem}
      </p>
      <div className="mt-4 flex flex-wrap gap-4">
        <button type="submit" disabled={busy} className="btn btn-solid">
          {t.save}
        </button>
        <button type="button" className="btn btn-line" onClick={onClose}>
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

function Stats({ locale, t }: { locale: Locale; t: Words }) {
  const { pro } = accountStore.use();
  if (!pro) return (
      <ProLock locale={locale} title={t.stats} text={t.statsText}>
        <ExampleStats locale={locale} />
      </ProLock>
    );
  return <ProStats t={t} />;
}

function ProStats({ t }: { t: Words }) {
  const { data, failed } = useRemote<JournalStatsResponse>(readAccount.journalStats);
  const [view, setView] = useState<keyof Words["views"]>("bySetup");
  if (!data) return <p role="status">{failed ? t.failedLoad : t.loading}</p>;
  const name = (g: JournalGroup) => (g.key === null ? t.none : view === "byMistake" ? t.m[g.key as JournalMistake] : view === "byHour" ? `${g.key.padStart(2, "0")}:00 - ${String((+g.key + 4) % 24).padStart(2, "0")}:00` : g.key);
  const rows = data[view];
  const top = Math.max(0.0001, ...rows.map((g) => Math.abs(g.averageResult)));
  return (
    <section>
      <h2>{t.stats}</h2>
      {!data.all ? (
        <p className="mt-4 text-lg">{t.noClosed}</p>
      ) : (
        <>
          <p className="num mt-4 text-lg">
            {t.average} <strong className={`display text-3xl ${toneOf(data.all.averageResult)}`}>{signed(data.all.averageResult)}</strong> <span className="text-muted">{one(fill(t.group, { trades: data.all.trades, wins: data.all.wins }))}</span>
          </p>
          <div role="group" className="mt-6 flex flex-wrap gap-2">
            {(Object.keys(t.views) as (keyof Words["views"])[]).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={view === k} onClick={() => setView(k)}>
                {t.views[k]}
              </button>
            ))}
          </div>
          <ul className="num mt-6 grid gap-5">
            {rows.map((g) => (
              <li key={g.key ?? "none"} className="grid grid-cols-[1fr_auto] gap-x-4 md:grid-cols-[14rem_1fr_6rem] md:items-center">
                <span>
                  <strong>{name(g)}</strong>
                  <span className="block text-base text-muted">{one(fill(t.group, { trades: g.trades, wins: g.wins }))}</span>
                </span>
                <span className="grid h-5 grid-cols-2 max-md:order-3 max-md:col-span-2 max-md:mt-1">
                  <span className="flex justify-end border-r border-white/50">{g.averageResult < 0 && <span className="bg-down" style={{ width: `${(-g.averageResult / top) * 100}%` }} />}</span>
                  <span>{g.averageResult > 0 && <span className="block h-full bg-up" style={{ width: `${(g.averageResult / top) * 100}%` }} />}</span>
                </span>
                <strong className={`text-right text-lg ${toneOf(g.averageResult)}`}>{signed(g.averageResult)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-muted">{t.few}</p>
        </>
      )}
    </section>
  );
}
