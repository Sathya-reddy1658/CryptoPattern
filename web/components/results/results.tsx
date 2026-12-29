"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import { SignalChart } from "@/components/signals/signal-chart";
import type { FullSignal, Locale, ResultsRange, ResultsResponse } from "@/lib/contracts";
import { getResults } from "@/lib/ui/api";
import type { resultsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent } from "@/lib/ui/i18n";
import { signedPercent, when } from "@/lib/ui/signals";

type Copy = (typeof resultsCopy)["en"];
/** Below this many trades the page says the numbers prove little. */
const FEW = 100;

/** The skyline: one block per trade, oldest on the left. Losses hang as far down as wins stand up. */
export function Skyline({ trades, chosen, onPick, cancelled, size = "h-80 md:h-96" }: { trades: FullSignal[]; chosen: string | undefined; onPick: (t: FullSignal) => void; cancelled: string; size?: string }) {
  const line = [...trades].reverse();
  const top = Math.max(0.001, ...line.map((x) => Math.abs(x.resultAfterFees ?? 0)));
  return (
    <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className={`flex min-w-full items-stretch gap-1.5 ${size}`} style={{ width: `${line.length * 2.9}rem`, maxWidth: line.length < 24 ? "max(100%, 60rem)" : undefined }}>
        {line.map((x) => {
          const v = x.resultAfterFees;
          const on = chosen === x.id;
          return (
            <li key={x.id} className="min-w-10 flex-1">
              <button type="button" aria-pressed={on} aria-label={`${x.coin} ${x.direction}, ${v === null ? cancelled : signedPercent(v)}`} onClick={() => onPick(x)} className={`relative block size-full ${on ? "bg-white/10" : "hover:bg-white/5"}`}>
                <span className="absolute inset-x-0 top-1/2 h-px bg-white/50" />
                {v === null ? (
                  <span className="absolute left-1/2 top-1/2 size-3 -translate-1/2 bg-[var(--night)] shadow-[inset_0_0_0_2px_var(--muted)]" />
                ) : (
                  <span className={`absolute inset-x-[12%] ${v >= 0 ? "bottom-1/2 bg-up" : "top-1/2 bg-down"} ${on ? "" : "opacity-75"}`} style={{ height: `${(Math.abs(v) / top) * 42 + 1}%` }} />
                )}
                <span className={`absolute inset-x-0 text-center text-sm font-semibold ${v !== null && v < 0 ? "bottom-[52%]" : "top-[53%]"}`}>{x.coin}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Results({ copy, board, locale, pick }: { copy: Copy; board: BoardCopy; locale: Locale; pick: string }) {
  const [range, setRange] = useState<ResultsRange>("all");
  const [data, setData] = useState<ResultsResponse | "off" | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState<FullSignal | null>(null);
  const asked = useRef<ResultsRange>("all");
  const load = useCallback(async (next: ResultsRange) => {
    asked.current = next;
    try {
      const r = await getResults(next);
      if (asked.current !== next) return;
      setData(r ?? "off");
      setFailed(false);
      setChosen(r?.trades.find((t) => t.resultAfterFees !== null) ?? null);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    const start = setTimeout(() => void load("all"), 0);
    return () => clearTimeout(start);
  }, [load]);

  if (!data)
    return (
      <div className="mt-12 min-h-[50svh]" role="status">
        <p className="lead">{failed ? board.words.failed : board.words.loading}</p>
        {failed && (
          <button type="button" className="btn btn-solid mt-5" onClick={() => void load(range)}>
            {board.words.retry}
          </button>
        )}
      </div>
    );
  if (data === "off" || (range === "all" && data.trades.length === 0))
    return (
      <div className="mt-12 min-h-[40svh] max-w-xl">
        <h2>{copy.empty.title}</h2>
        <p className="lead mt-4">{copy.empty.text}</p>
        <Link href={href(locale, copy.empty.href)} className="btn btn-solid mt-7">
          {copy.empty.button}
        </Link>
      </div>
    );
  const t = data.totals;
  const rate = (v: number | null, signed = true) => (v === null ? "–" : signed ? signedPercent(v) : percent(v));
  const totals: [string, string][] = [
    [copy.totals.count, String(t.count)],
    [copy.totals.wins, String(t.wins)],
    [copy.totals.losses, String(t.losses)],
    [copy.totals.breakeven, String(t.breakeven)],
    [copy.totals.cancelled, String(t.cancelled)],
    [copy.totals.stillOpen, String(t.stillOpen)],
    [copy.totals.winRate, rate(t.winRate, false)],
    [copy.totals.averageWin, rate(t.averageWin)],
    [copy.totals.averageLoss, rate(t.averageLoss)],
    [copy.totals.averageResult, rate(t.averageResult)],
    [copy.totals.totalResult, rate(t.totalResult)],
  ];
  return (
    <>
      {data.containsExamples && <p className="tag tag-example mt-6 !whitespace-normal !text-base">{copy.examples}</p>}
      <div role="group" className="mt-8 flex flex-wrap gap-2">
        {(["30", "90", "all"] as const).map((r) => (
          <button
            key={r}
            type="button"
            className="chip"
            aria-pressed={range === r}
            onClick={() => {
              setRange(r);
              void load(r);
            }}
          >
            {copy.ranges[r]}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="mt-4 font-semibold text-gold">
          {board.words.failed}
        </p>
      )}
      <p className="mb-2 mt-8 text-muted">{pick}</p>
      <Skyline trades={data.trades} chosen={chosen?.id} onPick={setChosen} cancelled={board.status.cancelled} />
      {chosen && (
        <section className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[1fr_2.2fr]">
          <div aria-live="polite">
            <SignalHead signal={chosen} copy={board} />
            <div className="mt-3">
              <StatusLine signal={chosen} copy={board} />
            </div>
            <p className="mt-4">{chosen.reason}</p>
            <Link href={href(locale, `/signals/${chosen.id}`)} className="link mt-2 inline-flex min-h-11 items-center">
              {board.words.full}
            </Link>
          </div>
          <div className="min-w-0">
            <SignalChart key={chosen.id} signal={chosen} words={board.words} names={board.names} events={board.events} example={board.example} replay={board.replay} />
          </div>
        </section>
      )}
      <section className="mt-20">
        {t.count < FEW && <p className="lead max-w-[46ch]">{fill(copy.small, { count: t.count })}</p>}
        <dl className="num mt-8 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          {totals.map(([name, value]) => (
            <div key={name}>
              <dt className="text-base text-muted">{name}</dt>
              <dd className="text-2xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-muted">{copy.past}</p>
      </section>
      <ul className="num mt-14 border-t border-rule">
        {data.trades.map((x) => (
          <li key={x.id} className="border-b border-rule">
            <Link href={href(locale, `/signals/${x.id}`)} className="grid min-h-14 grid-cols-[4rem_1fr_auto] items-center gap-x-4 py-2 hover:bg-white/5 md:grid-cols-[5rem_7rem_1fr_12rem_7rem]">
              <strong className="text-lg">{x.coin}</strong>
              <span className="text-muted">
                {x.direction === "long" ? "Long" : "Short"} {x.timeframe}
              </span>
              <span className="max-md:order-4 max-md:col-span-2 max-md:col-start-2">
                {board.status[x.status]} {x.example && <span className="tag tag-example ml-1">{board.example}</span>}
              </span>
              <span className="text-muted max-md:hidden">{x.closedAt && when(x.closedAt)}</span>
              <strong className={`text-right ${x.resultAfterFees === null ? "text-muted" : x.resultAfterFees < 0 ? "text-[var(--down-text)]" : "text-up"}`}>{rate(x.resultAfterFees)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
