"use client";

import { Title } from "@/components/ui/lit";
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
import { BigTitle } from "@/components/home/lower/big-title";
import { Coin } from "./coin";
import { FeeBite } from "./fee-bite";
import { Player } from "./player";
import { Sea } from "./sea";

type Copy = (typeof resultsCopy)["en"];
/** Below this many trades the page says the numbers prove little. */
const FEW = 100;
const own = {
  en: {
    title: "Pick a trade. Watch it happen.",
    list: "All of them",
    words: ["“TP hit” means it reached a planned price and took some profit.", "“Stop hit” means it gave up at the planned price.", "1h, 4h and 1d say how much time one candle covers: an hour, four hours, a day."],
    replay: "Replay a trade",
    range: "How far back",
    made: "Made-up trades, to show how this page works.",
    more: "More numbers",
    flat: "{n} more ended flat: nothing won, nothing lost.",
    pick: "Pick a trade",
    none: "Nothing finished in this time.",
    noScript: "The trades load with JavaScript. Turn it on to see them. The counting rules are below.",
  },
  hinglish: {
    title: "Ek trade chuno. Poora hota dekho.",
    list: "Saare ke saare",
    words: ["“TP” laga matlab tay price tak pahuncha aur thoda profit liya.", "“Stop” laga matlab tay price par haar maan li.", "1h, 4h aur 1d batate hain ki ek candle kitne time ki hai: ek ghanta, chaar ghante, ek din."],
    replay: "Trade phir se dekho",
    range: "Kitna peeche tak",
    made: "Banaye hue trade, page samjhane ke liye.",
    more: "Aur numbers",
    flat: "{n} aur barabar rahe: na jeet, na haar.",
    pick: "Ek trade chuno",
    none: "Is time mein kuch khatam nahi hua.",
    noScript: "Trades JavaScript se aate hain. Dekhne ke liye usse chalu karo. Ginti ke rules neeche hain.",
  },
};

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
  // While there are few trades, the coin shows how little they prove.
  const few = finished(everything ?? trades);
  const spot = trades.findIndex((x) => x.id === chosen?.id);
  const step = (to: number) => (trades[to] ? () => setChosen(trades[to]) : null);
  const label = data && data !== "off" && (data.containsExamples || everything?.some((x) => x.example)) && <p className="tag tag-example !whitespace-normal !text-base">{copy.examples}</p>;
  const totals = data && data !== "off" ? data.totals : null;
  const rate = (v: number | null, signed = true) => (v === null ? "–" : signed ? signedPercent(v) : percent(v));
  const rows: [string, string][] = totals
    ? [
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
      <Sea trades={everything} chosen={chosen?.id ?? null} onPick={show} cancelled={board.status.cancelled} tag={
          label && (
            <>
              {label}
              <p className="sea-made">{t.made}</p>
            </>
          )
        } locale={locale}>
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
            <h2 className="text-3xl md:text-4xl"><Title>{copy.empty.title}</Title></h2>
            <p className="lead mt-3">{copy.empty.text}</p>
            <Link href={href(locale, copy.empty.href)} className="btn btn-solid mt-6">
              {copy.empty.button}
            </Link>
          </div>
        )}
      </Sea>

      {data && !empty && (
        <>
          {totals && (
            <section className="shell tally">
              {label && (
                <div className="mb-5">
                  {label}
                  <p className="mt-2">{t.made}</p>
                </div>
              )}
              <dl className="num tally-three">
                {[
                  [copy.totals.count, totals.count],
                  [copy.totals.wins, totals.wins],
                  [copy.totals.losses, totals.losses],
                ].map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd className="display">{value}</dd>
                  </div>
                ))}
              </dl>
              {totals.breakeven > 0 && <p className="mt-3">{fill(t.flat, { n: totals.breakeven })}</p>}
              {totals.count < FEW && <p className="lead tally-few mt-7">{fill(copy.small, { count: totals.count })}</p>}
              <p className="mt-3">{copy.past}</p>
              <details className="more mt-4">
                <summary>{t.more}</summary>
                <dl className="num mt-4 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
                  {rows.map(([name, value]) => (
                    <div key={name}>
                      <dt className="text-base">{name}</dt>
                      <dd className="text-2xl font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </section>
          )}

          <section id="replay" aria-label={t.replay} className="shell replay">
            <BigTitle id="replay-title" text={t.title} />
            <div className="mt-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
              {label}
              <details className="more">
                <summary>
                  {t.range}: {copy.ranges[range]}
                </summary>
                <div role="group" aria-label={t.range} className="mt-2 flex flex-wrap gap-2">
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
              </details>
            </div>
            {failed && (
              <p role="alert" className="mt-4 font-semibold text-gold">
                {board.words.failed}
              </p>
            )}
            {trades.length > 0 ? <Strip trades={trades} tallest={tallest} chosen={chosen?.id} onPick={setChosen} cancelled={board.status.cancelled} name={t.pick} /> : <p className="lead mt-10">{t.none}</p>}
            {chosen && trades.length > 0 && <Player signal={chosen} tallest={tallest} board={board} locale={locale} onStep={{ older: step(spot + 1), newer: step(spot - 1) }} />}
          </section>

          <FeeBite locale={locale} />

          {few > 0 && few < FEW && <Coin key={few} count={few} locale={locale} />}
        </>
      )}

      {after}

      {data && !empty && trades.length > 0 && (
        <section id="list" className="shell pb-20">
          <h2 className="big"><Title>{t.list}</Title></h2>
          {label && <div className="mt-5">{label}</div>}
          <p className="mt-4 max-w-[62ch]">{t.words.join(" ")}</p>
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
                      {v !== null && (
                        <i
                          style={{
                            width: `${(Math.abs(v) / tallest) * 50}%`,
                            background: v < 0 ? "var(--down)" : "var(--up)",
                            [v < 0 ? "right" : "left"]: "50%",
                          }}
                        />
                      )}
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

const finished = (list: FullSignal[]) => list.filter((x) => x.resultAfterFees !== null).length;

/** Every trade as a small block, oldest on the left. This is what keyboards and screen readers use to choose. */
function Strip({ trades, tallest, chosen, onPick, cancelled, name }: { trades: FullSignal[]; tallest: number; chosen: string | undefined; onPick: (t: FullSignal) => void; cancelled: string; name: string }) {
  const box = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]")?.parentElement;
    // Only sideways: the page itself must not jump.
    if (el && on)
      el.scrollTo({
        left: on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2,
        behavior: motionAllowed() ? "smooth" : "instant",
      });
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
