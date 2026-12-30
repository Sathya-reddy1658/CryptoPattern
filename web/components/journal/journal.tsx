"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSignInLink } from "@/components/account/account-menu";
import "@/components/account/account.css";
import { GlowScene } from "@/components/account/glow/glow-scene";
import type { JournalResponse, JournalStatsResponse, JournalTrade, Locale } from "@/lib/contracts";
import { deleteTrade, readAccount } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href, rupees, shortDate } from "@/lib/ui/i18n";
import { useRemote, type Remote } from "@/lib/ui/remote";
import { accountStore, syncState } from "@/lib/ui/store";
import "./journal.css";
import { loadTrades, Picture } from "./picture";
import { Ticket } from "./ticket";
import { coin, copy, signed, toneOf, type Words } from "./words";

/** 50 come at a time. The picture wants them all, so the rest follow by themselves, up to 600. */
const PAGES = 11;
async function readOn(list: JournalTrade[], cursor: string | null, pages: number, show: (list: JournalTrade[], cursor: string | null) => boolean) {
  for (let i = 0; cursor && i < pages; i++) {
    const page: JournalResponse = await readAccount.journal(cursor);
    list = [...list, ...page.trades];
    cursor = page.nextCursor;
    if (!show(list, cursor)) return;
  }
}
function useAllTrades({ data }: Remote<JournalResponse>) {
  const [rest, setRest] = useState<{ of: JournalResponse; list: JournalTrade[]; cursor: string | null } | null>(null);
  useEffect(() => {
    if (!data?.nextCursor) return;
    let here = true;
    readOn(data.trades, data.nextCursor, PAGES, (list, cursor) => {
      if (here) setRest({ of: data, list, cursor });
      return here;
    }).catch(() => {}); // What is already on the page stays if a later part does not arrive.
    return () => {
      here = false;
    };
  }, [data]);
  const whole = data && rest?.of === data ? rest : null;
  const trades = useMemo(() => {
    if (whole) return whole.list;
    const first = data?.trades ?? [];
    const last = first.at(-1);
    if (!data?.nextCursor || !rest || !last) return first;
    // Reading again: the older trades from the last time stay in the picture until they arrive anew.
    const ids = new Set(first.map((x) => x.id));
    return [...first, ...rest.list.filter((x) => x.openedAt <= last.openedAt && !ids.has(x.id))];
  }, [whole, data, rest]);
  return {
    trades,
    cursor: whole ? whole.cursor : (data?.nextCursor ?? null),
    older: async () => {
      if (data && whole) await readOn(whole.list, whole.cursor, 1, (list, cursor) => (setRest({ of: data, list, cursor }), true));
    },
  };
}

export function Journal({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const { signedIn, pro } = accountStore.use();
  const signIn = useSignInLink(locale);
  const journal = useRemote<JournalResponse>(readAccount.journal);
  const [practice, setPractice] = useState(false);
  const { data } = journal;

  if (!signedIn)
    return (
      <>
        <div className="journal-head">
          <div>
            <h1 className="journal-title"><Title>{t.outTitle}</Title></h1>
            <p className="lead mt-5 max-w-[46ch]">{t.outText}</p>
          </div>
          <div className="max-w-[26rem] lg:justify-self-end">
            <Link href={signIn} className="btn btn-solid">
              {t.signIn}
            </Link>
            <p className="mt-3 text-muted">{t.signInText}</p>
            <Link href={href(locale, "/paper-trading")} className="link mt-1 inline-flex min-h-11 items-center">
              {t.never}
            </Link>
          </div>
        </div>
        <Picture locale={locale} t={t} trades={null} stats={null} pro={false} />
      </>
    );
  if (!data)
    return (
      <div role="status" className="min-h-[44rem]">
        <h1 className="journal-title"><Title>{t.title}</Title></h1>
        <p className="lead mt-5">{journal.failed ? t.failedLoad : t.loading}</p>
        {journal.failed && (
          <button type="button" className="btn btn-line mt-4" onClick={() => void journal.reload()}>
            {t.again}
          </button>
        )}
      </div>
    );
  return <Mine locale={locale} t={t} journal={journal} data={data} pro={pro} practice={practice} setPractice={setPractice} />;
}

interface MineProps {
  locale: Locale;
  t: Words;
  journal: Remote<JournalResponse>;
  data: JournalResponse;
  pro: boolean;
  practice: boolean;
  setPractice: (on: boolean) => void;
}

function Mine({ locale, t, journal, data, pro, practice, setPractice }: MineProps) {
  const { trades, cursor, older } = useAllTrades(journal);
  const first = data.total === 0 && data.paper.total === 0;
  const [firstId] = useState(() => crypto.randomUUID());
  const [form, setForm] = useState<{ id: string; trade?: JournalTrade } | null>(null);
  const [ghost, setGhost] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");
  const [rows, setRows] = useState(8);
  const add = useRef<HTMLButtonElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const inPicture = useMemo(() => trades.filter((x) => x.paper === practice), [trades, practice]);
  const open = (next: { id: string; trade?: JournalTrade }) => {
    setForm(next);
    setNote("");
    desk.current?.scrollIntoView({ block: "start" });
  };
  const close = () => {
    setForm(null);
    setTimeout(() => add.current?.focus({ preventScroll: true }), 0);
  };
  const remove = async (id: string) => {
    syncState.set("saving");
    setProblem("");
    try {
      await deleteTrade(id);
      syncState.set("saved");
      await journal.reload();
    } catch {
      syncState.set("failed");
      setProblem(t.notSaved);
    }
  };

  const ticket = {
    past: trades,
    t,
    onGhost: setGhost,
    onClose: close,
    onSaved: async () => {
      await journal.reload();
      setNote(t.savedOne);
      close();
    },
  };

  if (first)
    return (
      <div className="first-trade">
        <div>
          <h1 className="journal-title"><Title>{t.firstTitle}</Title></h1>
          <p className="lead mt-5 max-w-[34ch]">{t.firstText}</p>
          <Link href={href(locale, "/paper-trading")} className="btn btn-line mt-5 text-balance">
            {t.never}
          </Link>
        </div>
        <Ticket id={firstId} first {...ticket} />
        <FirstPicture t={t} ghost={ghost} />
      </div>
    );
  return (
    <>
      <div className="journal-head">
        <h1 className="journal-title"><Title>{t.title}</Title></h1>
        <div className="lg:justify-self-end">
          {/* The id is made once per form, so a retry never saves the trade twice. */}
          <button ref={add} type="button" disabled={!data.canAdd} className="btn btn-solid disabled:opacity-50" onClick={() => open({ id: crypto.randomUUID() })}>
            {t.add}
          </button>
          {data.limit !== null && <p className="num mt-3 text-muted">{fill(t.used, { n: data.total, limit: data.limit })}</p>}
        </div>
      </div>
      {!data.canAdd && <p className="mt-5 max-w-[60ch] font-semibold text-gold">{t.full}</p>}
      <p role="status" className="mt-3 min-h-7 font-semibold text-gold">
        {note}
      </p>

      <div ref={desk} className={`desk-row ${form ? "desk-writing" : ""}`}>
        <div className="min-w-0">
          {data.paper.total > 0 && (
            <div role="group" aria-label={t.kind} className="mb-3 flex flex-wrap gap-2">
              {[false, true].map((p) => (
                <button key={String(p)} type="button" className="chip" aria-pressed={practice === p} onClick={() => setPractice(p)}>
                  {p ? t.practice : t.real}
                </button>
              ))}
            </div>
          )}
          {pro ? (
            // Real and practice trades never share a statistic.
            <WithStats key={String(practice)} practice={practice} of={data}>
              {(stats) => <Picture locale={locale} t={t} trades={inPicture} stats={stats} pro ghost={practice ? null : ghost} />}
            </WithStats>
          ) : (
            <Picture key={String(practice)} locale={locale} t={t} trades={inPicture} stats={null} pro={false} ghost={practice ? null : ghost} />
          )}
        </div>
        {form && <Ticket key={form.id} id={form.id} trade={form.trade} {...ticket} />}
      </div>

      {data.total >= 5 && (
        <Link href={href(locale, "/journal/weekly-review")} className="week-door">
          <span>
            <span className="display block text-[1.6rem] md:text-3xl">{t.weeklyTitle}</span>
            <span className="mt-1 block text-lg">{t.weeklyText}</span>
          </span>
          <span className="link md:ml-auto">{t.weekly}</span>
        </Link>
      )}

      {trades.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8">
            <h2 className="part-title">{t.list}</h2>
            <a href="/api/journal/export" download="journal.csv" className="link inline-flex min-h-11 items-center">
              {t.download}
            </a>
          </div>
          <p role="alert" className="font-semibold text-gold">
            {problem}
          </p>
          <ul className="mt-3">
            {trades.slice(0, rows).map((x) => (
              <Row key={x.id} x={x} t={t} onEdit={() => open({ id: x.id, trade: x })} onRemove={() => void remove(x.id)} />
            ))}
          </ul>
          {(trades.length > rows || cursor) && (
            <button
              type="button"
              className="btn btn-line mt-6"
              onClick={() => {
                if (rows + 25 > trades.length && cursor) older().catch(() => setProblem(t.failedLoad));
                setRows(rows + 25);
              }}
            >
              {t.more}
            </button>
          )}
        </section>
      )}
    </>
  );
}

/** The trade grows here while it is written down. */
function FirstPicture({ t, ghost }: { t: Words; ghost: number | null }) {
  const input = useMemo(() => ({ trades: [], piles: null, hot: -1, ghost }), [ghost]);
  return (
    <GlowScene load={loadTrades} input={input} max={20} className="first-scene">
      <span data-pin="start" className="picture-start">
        {t.start}
      </span>
      <span data-pin="ghost" className="picture-start first-label">
        {ghost === null ? t.waits : t.yours}
      </span>
    </GlowScene>
  );
}

function WithStats({ practice, of, children }: { practice: boolean; of: JournalResponse; children: (stats: JournalStatsResponse | null) => React.ReactNode }) {
  // Read again whenever the trades were: the numbers always belong to the candles on the page.
  const { data } = useRemote<JournalStatsResponse>(useCallback(() => (of ? readAccount.journalStats(practice) : Promise.reject()), [practice, of]));
  return children(data);
}

function Row({ x, t, onEdit, onRemove }: { x: JournalTrade; t: Words; onEdit: () => void; onRemove: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="trade-row num" style={{ "--tone": x.result === null ? "var(--gold)" : x.result > 0 ? "var(--up)" : x.result < 0 ? "var(--down)" : "var(--muted)" } as React.CSSProperties}>
      <span className="font-semibold">
        {coin(x.market)} <span className="font-normal text-muted">{x.direction === "long" ? t.up : t.down}</span>
        {x.paper && <span className="tag tag-plain ml-2">{t.paper}</span>}
        <span className="block text-base font-normal text-muted">{shortDate(x.openedAt)}</span>
      </span>
      <span className="min-w-0 max-md:order-3 max-md:col-span-2">
        {x.entry} → {x.exit ?? t.open}
        <span className="block break-words text-base text-muted">{[x.setup, ...x.mistakes.map((m) => t.m[m]), x.note].filter(Boolean).join(" · ")}</span>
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
