"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale, SignalDirection, SignalsQuery, SignalsResponse, SignalTab } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { usePrices } from "@/lib/ui/prices";
import { isOpen, when } from "@/lib/ui/signals";
import { accountStore, REFRESH } from "@/lib/ui/store";
import { BoardCard, SignalHead, StatusLine, type BoardCopy } from "./board-card";
import { Distances, Ladder } from "./ladder";
import { SignalChart } from "./signal-chart";

export interface BoardWords extends BoardCopy {
  checked: string;
  tabs: Record<SignalTab, string>;
  directions: Record<SignalDirection, string>;
  loadMore: string;
  noMatch: { title: string; text: string; button: string };
  quiet: { title: string; text: string };
}

const LATE = 10 * 60_000;
/** Cards shown at first, and added with each "Load more". */
const STEP = 9;

export function Board({ copy, locale }: { copy: BoardWords; locale: Locale }) {
  const { words } = copy;
  const prices = usePrices();
  const { pro, signedIn } = accountStore.use();
  const [filter, setFilter] = useState<SignalsQuery>({});
  const [data, setData] = useState<SignalsResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [late, setLate] = useState(false);
  const [shown, setShown] = useState(STEP);
  const wanted = useRef(0);

  const load = useCallback(async () => {
    const mine = ++wanted.current;
    try {
      const r = await getSignals(filter);
      // A slower, older answer must not replace the one for the filter chosen last.
      if (mine !== wanted.current) return;
      setData(r);
      setLate(r.checkedAt !== null && Date.now() - Date.parse(r.checkedAt) > LATE);
      setFailed(false);
    } catch {
      if (mine === wanted.current) setFailed(true);
    }
  }, [filter]);
  // Signing in or getting PRO can open more signals, so ask again.
  useEffect(() => {
    const go = () => void load();
    const start = setTimeout(go, 0);
    const every = setInterval(() => !document.hidden && go(), 60_000);
    window.addEventListener(REFRESH, go);
    return () => {
      clearTimeout(start);
      clearInterval(every);
      window.removeEventListener(REFRESH, go);
    };
  }, [load, pro, signedIn]);

  const more = async () => {
    setShown(shown + STEP);
    if (!data?.nextCursor || data.signals.length > shown + STEP) return;
    const mine = wanted.current;
    try {
      const r = await getSignals({ ...filter, cursor: data.nextCursor });
      if (mine === wanted.current) setData({ ...r, signals: [...data.signals, ...r.signals] });
    } catch {
      setFailed(true);
    }
  };

  const price = (symbol: string) => (prices.fresh ? (prices.of[symbol] ?? null) : null);
  const set = (change: Partial<SignalsQuery>) => {
    setFilter({ ...filter, ...change });
    setShown(STEP);
  };
  const plain = !filter.status && !filter.symbol && !filter.direction;
  const signals = data?.signals ?? [];
  const lead = plain ? (signals.find((s) => !s.locked && isOpen(s)) ?? signals.find((s) => !s.locked && s.status !== "cancelled")) : undefined;
  const rest = signals.filter((s) => s !== lead);
  const total = data ? data.counts.active + data.counts.waiting + data.counts.closed : 0;
  const tabs: [SignalTab | undefined, string, number][] = [[undefined, words.all, total], ...(["active", "waiting", "closed"] as const).map((t): [SignalTab, string, number] => [t, copy.tabs[t], data?.counts[t] ?? 0])];

  if (!data)
    return (
      <div className="mt-12 min-h-[60svh]" role="status">
        <p className="lead">{failed ? words.failed : words.loading}</p>
        {failed && (
          <button type="button" className="btn btn-solid mt-5" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  if (plain && total === 0)
    return (
      <div className="mt-12 min-h-[40svh] max-w-xl">
        <h2>{copy.quiet.title}</h2>
        <p className="lead mt-4">{copy.quiet.text}</p>
        <Link href={href(locale, "/academy")} className="btn btn-solid mt-7">
          {words.offButton}
        </Link>
      </div>
    );
  return (
    <>
      <p className={`num mt-6 max-w-[62ch] ${late || !data.checkedAt ? "font-semibold text-gold" : "text-muted"}`}>
        {data.checkedAt ? fill(copy.checked, { time: when(data.checkedAt) }) : words.never} {late && words.late}
      </p>
      {lead && !lead.locked && (
        <section className="mt-12 grid gap-x-12 gap-y-8 lg:grid-cols-[2fr_1fr] lg:items-center" aria-label={isOpen(lead) ? words.lead : words.was}>
          <div className="min-w-0">
            <p className="eyebrow mb-3">{isOpen(lead) ? words.lead : words.was}</p>
            <SignalHead signal={lead} copy={copy} big />
            <div className="mt-6">
              <SignalChart key={lead.id} signal={lead} words={words} names={copy.names} events={copy.events} example={copy.example} replay={copy.replay} size="h-80 md:h-[30rem]" />
            </div>
          </div>
          <div>
            <StatusLine signal={lead} copy={copy} />
            <div className="mt-6">
              <Ladder signal={lead} price={price(lead.symbol)} names={copy.names} words={words} />
            </div>
            <div className="mt-4">
              <Distances signal={lead} price={price(lead.symbol)} words={words} />
            </div>
            <p className="mt-5">
              <strong>{copy.why}:</strong> {lead.reason}
            </p>
            <p className="mt-2 text-base text-muted">{copy.education}</p>
            <Link href={href(locale, `/signals/${lead.id}`)} className="btn btn-solid mt-6">
              {words.full}
            </Link>
          </div>
        </section>
      )}
      <div className="mt-20 flex flex-wrap items-end gap-x-8 gap-y-4">
        <div role="group" className="flex flex-wrap gap-2">
          {tabs.map(([id, name, n]) => (
            <button key={name} type="button" className="chip num" aria-pressed={filter.status === id} onClick={() => set({ status: id })}>
              {name} {n}
            </button>
          ))}
        </div>
        <div role="group" className="flex flex-wrap gap-2">
          {(["long", "short"] as const).map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={filter.direction === d} onClick={() => set({ direction: filter.direction === d ? undefined : d })}>
              {copy.directions[d]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 font-semibold">
          {words.coin}
          <select className="field !min-h-11 !w-auto" value={filter.symbol ?? ""} onChange={(e) => set({ symbol: e.target.value || undefined })}>
            <option value="">{words.everyCoin}</option>
            {prices.coins.map((c) => (
              <option key={c} value={`${c}USDT`}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed && (
        <p role="alert" className="mt-6 font-semibold text-gold">
          {words.failed}
        </p>
      )}
      {signals.length === 0 ? (
        <div className="mt-10 max-w-xl">
          <h2 className="part-title">{copy.noMatch.title}</h2>
          <p className="mt-2">{copy.noMatch.text}</p>
          <button type="button" className="btn btn-line mt-5" onClick={() => setFilter({})}>
            {copy.noMatch.button}
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid grid-flow-dense gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rest.slice(0, shown).map((s) => (
            <BoardCard key={s.id} signal={s} price={price(s.symbol)} copy={copy} locale={locale} />
          ))}
        </ul>
      )}
      {(data.nextCursor || rest.length > shown) && (
        <button type="button" className="btn btn-line mt-8" onClick={() => void more()}>
          {copy.loadMore}
        </button>
      )}
    </>
  );
}
