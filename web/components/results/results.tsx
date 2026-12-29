"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { BoardCopy } from "@/components/signals/board-card";
import type { FullSignal, Locale, ResultsRange, ResultsResponse } from "@/lib/contracts";
import { getResults } from "@/lib/ui/api";
import type { resultsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent } from "@/lib/ui/i18n";
import { motionAllowed } from "@/lib/ui/motion";
import { signedPercent, when } from "@/lib/ui/signals";
import { Player } from "./player";
import { Sea } from "./sea";

type Copy = (typeof resultsCopy)["en"];
/** Below this many trades the page says the numbers prove little. */
const FEW = 100;
const own = {
  en: { list: "All of them", replay: "Replay a trade", range: "How far back", pick: "Pick a trade", none: "Nothing finished in this time.", noScript: "The trades load with JavaScript. Turn it on to see them. The counting rules are below." },
  hinglish: { list: "Saare ke saare", replay: "Trade phir se dekho", range: "Kitna peeche tak", pick: "Ek trade chuno", none: "Is time mein kuch khatam nahi hua.", noScript: "Trades JavaScript se aate hain. Dekhne ke liye usse chalu karo. Ginti ke rules neeche hain." },
};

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

/** The page from the first trade to the last row. The server sends the words, the trades come after. */
export function Results({ children, copy, board, locale, after }: { children: ReactNode; copy: Copy; board: BoardCopy; locale: Locale; after: ReactNode }) {
  const t = own[locale];
  const [range, setRange] = useState<ResultsRange>("all");
  const [data, setData] = useState<ResultsResponse | "off" | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState<FullSignal | null>(null);
  const [everything, setEverything] = useState<FullSignal[] | null>(null);
  const asked = useRef<ResultsRange>("all");
  const load = useCallback(async (next: ResultsRange) => {
    asked.current = next;
    try {
      const r = await getResults(next);
      if (asked.current !== next) return;
      setData(r ?? "off");
      setFailed(false);
      if (next === "all") setEverything(r?.trades ?? []);
      setChosen((now) => r?.trades.find((x) => x.id === now?.id) ?? r?.trades.find((x) => x.resultAfterFees !== null) ?? r?.trades[0] ?? null);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    const start = setTimeout(() => void load("all"), 0);
    return () => clearTimeout(start);
  }, [load]);

  const show = (x: FullSignal) => {
    setChosen(x);
    document.getElementById("replay")?.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "instant" });
  };
  const trades = data && data !== "off" ? data.trades : [];
  const empty = data === "off" || everything?.length === 0;
  const tallest = Math.max(0.0001, ...(everything ?? trades).map((x) => Math.abs(x.resultAfterFees ?? 0)));
  const spot = trades.findIndex((x) => x.id === chosen?.id);
  const step = (to: number) => (trades[to] ? () => setChosen(trades[to]) : null);
  const label = data && data !== "off" && (data.containsExamples || everything?.some((x) => x.example)) && <p className="tag tag-example !whitespace-normal !text-base">{copy.examples}</p>;
  const totals = data && data !== "off" ? data.totals : null;
  const rate = (v: number | null, signed = true) => (v === null ? "–" : signed ? signedPercent(v) : percent(v));
  const rows: [string, string][] = totals
    ? [
        [copy.totals.count, String(totals.count)],
        [copy.totals.wins, String(totals.wins)],
        [copy.totals.losses, String(totals.losses)],
        [copy.totals.breakeven, String(totals.breakeven)],
        [copy.totals.cancelled, String(totals.cancelled)],
        [copy.totals.stillOpen, String(totals.stillOpen)],
        [copy.totals.winRate, rate(totals.winRate, false)],
        [copy.totals.averageWin, rate(totals.averageWin)],
        [copy.totals.averageLoss, rate(totals.averageLoss)],
        [copy.totals.averageResult, rate(totals.averageResult)],
        [copy.totals.totalResult, rate(totals.totalResult)],
      ]
    : [];

  return (
    <>
      <Sea trades={everything} chosen={chosen?.id ?? null} onPick={show} cancelled={board.status.cancelled} tag={label} locale={locale}>
        {children}
        {!data && (
          <div role="status" className="mt-6 min-h-14">
            <p className="needs-js text-muted">{failed ? board.words.failed : board.words.loading}</p>
            <noscript>{t.noScript}</noscript>
            {failed && (
              <button type="button" className="btn btn-solid mt-4" onClick={() => void load(range)}>
                {board.words.retry}
              </button>
            )}
          </div>
        )}
        {empty && (
          <div className="mt-8 max-w-xl">
            <h2 className="text-3xl md:text-4xl">{copy.empty.title}</h2>
            <p className="lead mt-3">{copy.empty.text}</p>
            <Link href={href(locale, copy.empty.href)} className="btn btn-solid mt-6">
              {copy.empty.button}
            </Link>
          </div>
        )}
      </Sea>

      {data && !empty && (
        <>
          <section id="replay" aria-label={t.replay} className="shell replay">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div role="group" aria-label={t.range} className="flex flex-wrap gap-2">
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
              {label}
            </div>
            {failed && (
              <p role="alert" className="mt-4 font-semibold text-gold">
                {board.words.failed}
              </p>
            )}
            {trades.length > 0 ? <Strip trades={trades} tallest={tallest} chosen={chosen?.id} onPick={setChosen} cancelled={board.status.cancelled} name={t.pick} /> : <p className="lead mt-10">{t.none}</p>}
            {chosen && trades.length > 0 && <Player signal={chosen} tallest={tallest} board={board} locale={locale} onStep={{ older: step(spot + 1), newer: step(spot - 1) }} />}
          </section>

          <section className="shell tally">
            {totals && totals.count < FEW && <p className="display tally-few">{fill(copy.small, { count: totals.count })}</p>}
            <dl className="num mt-10 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
              {rows.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-base text-muted">{name}</dt>
                  <dd className="text-2xl font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-muted">{copy.past}</p>
          </section>
        </>
      )}

      {after}

      {data && !empty && trades.length > 0 && (
        <section id="list" className="shell pb-20">
          <h2>{t.list}</h2>
          {label && <div className="mt-5">{label}</div>}
          <ul className="num rows">
            {trades.map((x) => {
              const v = x.resultAfterFees;
              return (
                <li key={x.id} data-on={x.id === chosen?.id || undefined}>
                  <button type="button" onClick={() => show(x)}>
                    <strong className="text-lg">{x.coin}</strong>
                    <span className="text-muted">
                      {x.direction === "long" ? "Long" : "Short"} {x.timeframe}
                    </span>
                    <span className="rows-state">
                      {board.status[x.status]} {x.example && <span className="tag tag-example ml-1">{board.example}</span>}
                    </span>
                    <span className="rows-when">{x.closedAt && when(x.closedAt)}</span>
                    <span aria-hidden className="rows-bar">
                      {v !== null && <i style={{ width: `${(Math.abs(v) / tallest) * 50}%`, background: v < 0 ? "var(--down)" : "var(--up)", [v < 0 ? "right" : "left"]: "50%" }} />}
                    </span>
                    <strong className={`rows-result ${v === null ? "text-muted" : v < 0 ? "text-[var(--down-text)]" : "text-up"}`}>{rate(v)}</strong>
                  </button>
                  <Link href={href(locale, `/signals/${x.id}`)} className="link" aria-label={`${board.words.full}: ${x.coin}, ${x.closedAt ? when(x.closedAt) : ""}`}>
                    {board.words.full}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

/** Every trade as a small block, oldest on the left. This is what keyboards and screen readers use to choose. */
function Strip({ trades, tallest, chosen, onPick, cancelled, name }: { trades: FullSignal[]; tallest: number; chosen: string | undefined; onPick: (t: FullSignal) => void; cancelled: string; name: string }) {
  const box = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]")?.parentElement;
    // Only sideways: the page itself must not jump.
    if (el && on) el.scrollTo({ left: on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2, behavior: motionAllowed() ? "smooth" : "instant" });
  }, [chosen]);
  return (
    <ul ref={box} aria-label={name} className="strip">
      {[...trades].reverse().map((x) => {
        const v = x.resultAfterFees;
        return (
          <li key={x.id}>
            <button type="button" aria-pressed={x.id === chosen} aria-label={`${x.coin} ${x.direction}, ${v === null ? cancelled : signedPercent(v)}`} onClick={() => onPick(x)}>
              <span aria-hidden className="strip-block" data-kind={v === null ? "none" : v < 0 ? "down" : "up"} style={v === null ? undefined : { height: `${(Math.abs(v) / tallest) * 46 + 1}%` }} />
              <span aria-hidden className="strip-name" data-low={(v ?? 1) > 0 || undefined}>
                {x.coin}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
