"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { GlowScene } from "@/components/account/glow/glow-scene";
import type { JournalMistake, JournalGroup, JournalStatsResponse, JournalTrade, Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { href, rupees, shortDate } from "@/lib/ui/i18n";
import { exampleGroups, exampleTrades } from "./example";
import { coin, groupName, keysOf, signed, toneOf, totalOf, type View, type Words } from "./words";
import { LATEST } from "@/components/account/glow/latest";

export const loadTrades = () => import("@/components/account/glow/trades").then((m) => m.default);
const watchWidth = (fn: () => void) => {
  window.addEventListener("resize", fn);
  return () => window.removeEventListener("resize", fn);
};
/** As many piles as have room for their names. The list has the rest. */
const useRoom = () => useSyncExternalStore(watchWidth, () => (window.innerWidth < 360 ? 2 : window.innerWidth < 640 ? 3 : window.innerWidth < 1024 ? 5 : 7), () => 7);
const plainKey = (g: JournalGroup, view: View) => (view === "bySetup" ? (g.key?.toLowerCase() ?? null) : g.key);
const VIEWS = ["byMistake", "bySetup", "byHour"] as const;

interface Props {
  locale: Locale;
  t: Words;
  /** Newest first. Null: nobody is signed in, so everything shown is the example. */
  trades: JournalTrade[] | null;
  /** Statistics from the server. Null without PRO, or while they load. */
  stats: JournalStatsResponse | null;
  pro: boolean;
  /** The result of the trade being written down, or null. */
  ghost?: number | null;
}

/** Every trade is one thin bar: in a row, or grouped by what the person asks. */
export function Picture({ locale, t, trades, stats, pro, ghost = null }: Props) {
  const [view, setView] = useState<View | null>(trades === null || (pro && trades.length >= 10) ? "byMistake" : null);
  const [picked, setPicked] = useState<string | null>(null);
  const room = useRoom();
  const example = useMemo(() => exampleTrades(), []);
  // Without PRO a question is answered with made-up trades, and the page says so.
  const own = trades !== null && (view === null || pro);
  const shown = own ? trades : example;

  const groups = useMemo(() => {
    if (!view) return [];
    return [...(own ? (stats?.[view] ?? []) : exampleGroups(example, view))].sort((a, b) => totalOf(a) - totalOf(b));
  }, [view, own, stats, example]);
  // The loudest piles get a place in the picture. The list under it has them all.
  const piles = useMemo(() => {
    const loud = [...groups].sort((a, b) => Math.abs(totalOf(b)) - Math.abs(totalOf(a))).slice(0, room);
    return groups.filter((g) => loud.includes(g));
  }, [groups, room]);
  const costly = groups.find((g) => g.key !== null && totalOf(g) < 0);

  // More than this in one row, and a candle is only a line.
  const row = room < 5 ? 24 : 60;
  const input = useMemo(() => {
    const names = piles.map((g) => (view ? plainKey(g, view) : null));
    const list = [...shown].reverse().slice(view ? -600 : -row);
    return {
      trades: list.map((x) => ({ id: x.id, result: x.result, groups: view ? keysOf(x, view).flatMap((k) => (names.includes(k) ? [names.indexOf(k)] : [])) : [] })),
      piles: view && piles.length ? piles.length : null,
      hot: costly ? piles.indexOf(costly) : -1,
      ghost: view ? null : ghost,
    };
  }, [shown, piles, view, costly, ghost, row]);

  const total = (g: JournalGroup) => `${signed(totalOf(g), 1)}${g.totalAmount !== null ? ` (${g.totalAmount > 0 ? "+" : ""}${rupees(g.totalAmount)})` : ""}`;
  const won = (g: JournalGroup) => fill(t.wonOf, { wins: g.wins, trades: g.trades });
  const all = own ? (stats?.all ?? null) : null;
  const seen = picked && view === null ? shown.find((x) => x.id === picked) : null;
  // A question needs some trades to have an answer.
  const asks = trades === null || trades.length >= 5;

  return (
    <figure className="picture">
      <div className="picture-words">
        <div aria-live="polite" className="min-w-0">
          {!own && (
            <p className="mb-3 flex flex-wrap items-center gap-2">
              <span className="tag tag-example">Example</span> <span className="text-muted">{t.made}</span>
            </p>
          )}
          {view === null ? (
            <>
              <h2 className="picture-answer">{all && all.trades >= 5 ? fill(t.wonOf, { wins: all.wins, trades: all.trades }) : t.orderTitle}</h2>
              <p className="mt-3 max-w-[56ch] text-lg">
                {t.orderText} {shown.length > row && fill(t.latest, { n: row })}
              </p>
            </>
          ) : costly ? (
            <>
              <p className="text-lg font-semibold text-gold">{t.costsMost}</p>
              <h2 className="picture-answer mt-1"><Title>{groupName(t, view, costly.key)}</Title></h2>
              <p className="num mt-3 text-lg">
                {view === "byMistake" && costly.key && t.explain[costly.key as JournalMistake]} {won(costly)}. {(costly.totalAmount ?? 0) < 0 && <strong className="text-[var(--down-text)]">{fill(t.gone, { sum: rupees(-costly.totalAmount!) })}</strong>}
              </p>
              <p className="mt-1 text-muted">
                {t.zero}
              </p>
            </>
          ) : (
            <h2 className="picture-answer">{own && !stats ? t.loading : groups.length ? t.noCost : t.noClosed}</h2>
          )}
        </div>
        {asks && (
          <div role="group" aria-label={t.ask} className="picture-asks">
            {VIEWS.map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={view === k} onClick={() => setView(k)}>
                {t.asks[k]}
              </button>
            ))}
            <button type="button" className="chip" aria-pressed={view === null} onClick={() => setView(null)}>
              {t.order}
            </button>
          </div>
        )}
      </div>

      <GlowScene load={loadTrades} input={input} max={1400} className="picture-scene" onPick={setPicked}>
        <span data-pin="start" className="picture-start">
          {t.start}
        </span>
        {piles.map((g, i) => (
          <span key={i} data-pin={`pile-${i}`} className="num picture-pile">
            <strong className={`block ${g === costly ? "text-gold" : ""}`}>{groupName(t, view!, g.key)}</strong>
            {fill(t.ofAll, { wins: g.wins, trades: g.trades })}
          </span>
        ))}
        {seen && (
          <span className="num picture-note">
            <strong>{coin(seen.market)}</strong> {shortDate(seen.openedAt)} <strong className={toneOf(seen.result ?? 0)}>{seen.result === null ? t.open : signed(seen.result)}</strong>
          </span>
        )}
      </GlowScene>

      {view !== null && groups.length > 0 && (
        <figcaption className="picture-list">
          {piles.some((g) => g.trades > LATEST) && <p className="text-base text-muted">{fill(t.zeroMany, { n: LATEST })}</p>}
          {view === "byMistake" && piles.some((g) => g.key === "no-stop" || g.key === "moved-stop") && <p className="text-muted">{t.exits}</p>}
          <details>
            <summary className="link inline-flex min-h-11 items-center">{fill(t.allGroups, { n: groups.length })}</summary>
            <ul className="num grid gap-x-12 md:grid-cols-2">
              {groups.map((g) => (
                <li key={g.key ?? "none"} className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-rule py-2.5">
                  <strong>{groupName(t, view, g.key)}</strong>
                  <strong className={`text-right ${toneOf(totalOf(g))}`}>{total(g)}</strong>
                  <span className="text-base text-muted">{won(g)}</span>
                  <span className="text-right text-base text-muted">
                    {t.average} {signed(g.averageResult)}
                  </span>
                  {view === "byMistake" && g.key && <span className="col-span-2 text-base text-muted">{t.explain[g.key as JournalMistake]}</span>}
                </li>
              ))}
            </ul>
          </details>
          {own && (all?.trades ?? 0) < 20 && <p className="mt-2 text-muted">{t.few}</p>}
          {!own && trades !== null && (
            <p className="mt-3 text-lg font-semibold">
              {t.exampleLock}{" "}
              <Link href={href(locale, "/pro")} className="link whitespace-nowrap">
                {t.pro}
              </Link>
            </p>
          )}
        </figcaption>
      )}
      {!asks && <p className="picture-list text-lg text-muted">{t.later}</p>}
    </figure>
  );
}
