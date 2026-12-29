"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import type { BoardWords } from "@/components/signals/board";
import type { Locale, Signal, SignalTab } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { floorOf, liftKind, newsOf } from "@/lib/ui/lift";
import type { LiftWords } from "@/lib/ui/lift-words";
import { usePrices } from "@/lib/ui/prices";
import { priceText, tabOf, when } from "@/lib/ui/signals";
import { Doors, PriceNow, Pull, Result, Route, StateIcon, StateWord, Tags, toneOf, type TowerCopy } from "./parts";
import "@/styles/signals.css";
import { Tower } from "./tower";
import { useBoard, type BoardData } from "./use-board";
import { Awake, usePriceSource, useSignalPrice } from "./use-price";
import { useSlide } from "./use-slide";

const LATE = 10 * 60_000;
/** Finished rows shown at first, and added with each "Load more". */
const STEP = 8;
const GROUPS = ["active", "waiting", "closed"] as const;

export function ControlRoom({ copy: board, lift, locale, first }: { copy: BoardWords; lift: LiftWords; locale: Locale; first: BoardData | null }) {
  const { words } = board;
  const copy = useMemo<TowerCopy>(() => ({ board, lift }), [board, lift]);
  const { signals, shown, meta, failed, filter, setFilter, load, more, hasMore } = useBoard(first);
  const { coins } = usePrices();
  const [chosen, setChosen] = useState<string | null>(null);
  const [closed, setClosed] = useState(STEP);
  const [late, setLate] = useState(false);
  const room = useRef<HTMLDivElement>(null);
  const [awake, setAwake] = useState(true);
  const checkedAt = meta?.checkedAt ?? null;

  useEffect(() => {
    const look = () => setLate(checkedAt !== null && Date.now() - Date.parse(checkedAt) > LATE);
    const start = setTimeout(look, 4000);
    const every = setInterval(look, 60_000);
    return () => {
      clearTimeout(start);
      clearInterval(every);
    };
  }, [checkedAt]);
  useEffect(() => {
    if (!room.current) return;
    const watch = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { rootMargin: "20%" });
    watch.observe(room.current);
    return () => watch.disconnect();
  }, [meta === null]); // eslint-disable-line react-hooks/exhaustive-deps -- the room exists once there is data

  if (!meta)
    return (
      <div className="mt-8 min-h-[60svh]" role="status">
        <p className="lead">{failed ? words.failed : words.loading}</p>
        {failed && (
          <button type="button" className="btn btn-solid mt-5" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  const plain = !filter.status && !filter.symbol && !filter.direction;
  const total = meta.counts.active + meta.counts.waiting + meta.counts.closed;
  if (plain && total === 0) return <EmptyBuilding copy={copy} locale={locale} />;

  const pick = shown.find((s) => s.id === chosen) ?? shown.find((s) => !s.locked) ?? shown[0];
  const tabs: [SignalTab | undefined, string, number][] = [[undefined, words.all, total], ...GROUPS.map((t): [SignalTab, string, number] => [t, board.tabs[t], meta.counts[t]])];
  const coinsHere = [...new Set([...coins, ...signals.map((s) => s.coin)])];
  const change = (next: typeof filter) => {
    setFilter({ ...filter, ...next });
    setClosed(STEP);
  };
  return (
    <Awake value={awake}>
      <div className="mt-5 flex items-center gap-x-6 gap-y-3 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 max-md:pb-1 md:flex-wrap [&>*]:shrink-0">
        <div role="group" aria-label={lift.state} className="flex gap-1.5">
          {tabs.map(([id, name, n]) => (
            <button key={name} type="button" className="chip num whitespace-nowrap" aria-pressed={filter.status === id} onClick={() => change({ status: id })}>
              {name} {n}
            </button>
          ))}
        </div>
        <div role="group" aria-label={lift.direction} className="flex gap-1.5">
          {(["long", "short"] as const).map((d) => (
            <button key={d} type="button" className="chip whitespace-nowrap" aria-pressed={filter.direction === d} onClick={() => change({ direction: filter.direction === d ? undefined : d })}>
              {d === "long" ? "▲" : "▼"} {board.directions[d]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 font-semibold">
          {words.coin}
          <select className="field !min-h-11 !w-auto" value={filter.symbol ?? ""} onChange={(e) => change({ symbol: e.target.value || undefined })}>
            <option value="">{words.everyCoin}</option>
            {coinsHere.map((c) => (
              <option key={c} value={`${c}USDT`}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed && (
        <p role="alert" className="mt-4 font-semibold text-gold">
          {words.failed}
        </p>
      )}
      {!pick ? (
        <div className="mt-10 min-h-[50svh] max-w-xl">
          <h2 className="part-title">{board.noMatch.title}</h2>
          <p className="mt-2">{board.noMatch.text}</p>
          <button type="button" className="btn btn-line mt-5" onClick={() => setFilter({})}>
            {board.noMatch.button}
          </button>
        </div>
      ) : (
        <div ref={room} data-asleep={awake ? undefined : true} className="mt-4 grid lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Tower signals={signals} shown={shown} picked={pick.id} onPick={setChosen} copy={copy} />
          <Panel key={pick.id} signal={pick} copy={copy} locale={locale} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
        <SourceLine lift={lift} />
        <p className={`num ${late || !checkedAt ? "font-semibold text-gold" : "text-muted"}`}>
          {checkedAt ? fill(board.checked, { time: when(checkedAt) }) : words.never} {late && words.late}
        </p>
      </div>
      <p className="mt-4 md:hidden">{lift.how}</p>
      <News signals={signals} copy={copy} locale={locale} />
      <List shown={shown} closed={closed} filterKey={JSON.stringify(filter)} copy={copy} locale={locale} />
      {(hasMore || shown.filter((s) => tabOf(s.status) === "closed").length > closed) && (
        <button
          type="button"
          className="btn btn-line mt-6"
          onClick={() => {
            setClosed(closed + STEP);
            if (hasMore) void more();
          }}
        >
          {board.loadMore}
        </button>
      )}
    </Awake>
  );
}

function SourceLine({ lift }: { lift: LiftWords }) {
  const source = usePriceSource();
  return (
    <p className={`flex items-center gap-3 pl-1 font-semibold ${source === "none" ? "text-gold" : source === "live" ? "text-up" : ""}`}>
      {source === "live" && <span aria-hidden className="live-dot" />}
      {source === "live" ? lift.live : source === "polled" ? lift.polled : lift.paused}
    </p>
  );
}

/** The lift you picked, close up. */
function Panel({ signal: s, copy, locale }: { signal: Signal; copy: TowerCopy; locale: Locale }) {
  const { board, lift } = copy;
  const to = href(locale, `/signals/${s.id}`);
  const head = (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="!text-5xl">{s.coin}</h2>
        <Tags signal={s} copy={board} />
      </div>
      <p className="mt-3 text-lg">
        <StateWord signal={s} copy={board} />
      </p>
    </>
  );
  return (
    <ViewTransition name={`lift-${s.id}`} share="step-in" default="none">
      <section aria-label={s.coin} className={`tone-${toneOf(s)} panel rise relative flex flex-col p-5 md:p-6 ${s.locked ? "gold-edge" : ""}`} style={{ "--delay": "0s" } as React.CSSProperties}>
        {head}
        {s.locked ? (
          <>
            <div role="img" aria-label={lift.sealedAlt} className="relative my-5 min-h-36 flex-1">
              <Doors />
            </div>
            <p className="font-semibold">{lift.opens}</p>
            <Link href={href(locale, "/pro")} className="btn btn-solid mt-4">
              {board.locked.button}
            </Link>
            <Link href={to} className="link mt-1 inline-flex min-h-11 items-center self-start">
              {board.words.full}
            </Link>
          </>
        ) : (
          <>
            {tabOf(s.status) !== "closed" ? (
              <>
                <p className="num mt-5">
                  <span className="block text-muted">{board.words.now}</span>
                  <span className="display text-4xl">
                    <PriceNow signal={s} copy={copy} />
                  </span>
                </p>
                <div className="mt-4">
                  <Pull signal={s} copy={copy} />
                </div>
              </>
            ) : (
              <div className="mt-5">
                <Result signal={s} copy={board} big />
                <Route signal={s} copy={copy} className="mt-4 h-24 w-full" />
              </div>
            )}
            <p className="mt-5 line-clamp-4">
              <strong>{board.why}:</strong> {s.reason}
            </p>
            <p className="mb-5 mt-1 text-base text-muted">{board.education}</p>
            <Link href={to} prefetch className="btn btn-solid mt-auto">
              {lift.inside}
            </Link>
          </>
        )}
      </section>
    </ViewTransition>
  );
}

function News({ signals, copy, locale }: { signals: Signal[]; copy: TowerCopy; locale: Locale }) {
  const news = useMemo(() => newsOf(signals, 4), [signals]);
  return (
    <section aria-labelledby="news" className="mt-10">
      <h2 id="news" className="part-title">
        {copy.lift.news}
      </h2>
      {news.length === 0 && <p className="mt-2 text-muted">{copy.lift.noNews}</p>}
      <ol className="mt-4 grid border-t border-white/15 sm:grid-cols-2 lg:grid-cols-4">
        {news.map(({ signal: s, event: e }) => (
          <li key={e.hash + e.sequence + s.id} className={`tone-${toneOf(s)} border-white/15 max-lg:border-b lg:border-r`}>
            <Link href={href(locale, `/signals/${s.id}`)} className="num block h-full py-4 pr-5 hover:bg-white/5 lg:pl-5">
              <span className="block text-base text-muted">{when(e.at)}</span>
              <span className="mt-1 flex items-center gap-2 text-lg font-bold">
                <span aria-hidden className="h-5 w-1.5 bg-[var(--tone)]" />
                {s.coin}: {copy.board.events[e.kind]}
              </span>
              <span className="mt-1 flex items-center gap-2">
                {e.price && priceText(e.price)}
                {s.example && <span className="tag tag-example">{copy.board.example}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function List({ shown, closed, filterKey, copy, locale }: { shown: Signal[]; closed: number; filterKey: string; copy: TowerCopy; locale: Locale }) {
  const list = useRef<HTMLDivElement>(null);
  useSlide(list, filterKey + closed);
  return (
    <div ref={list} className="relative mt-12 grid gap-10">
      {GROUPS.map((tab) => {
        const rows = shown.filter((s) => tabOf(s.status) === tab);
        return (
          rows.length > 0 && (
            <section key={tab} aria-label={copy.lift.groups[tab]}>
              <h2 className="part-title">{copy.lift.groups[tab]}</h2>
              {[rows.filter((s) => !s.locked).slice(0, tab === "closed" ? closed : undefined), rows.filter((s) => s.locked)].map(
                (part, i) =>
                  part.length > 0 && (
                    <ul key={i} className={i ? "sealed-row mt-2.5" : "mt-4 grid gap-2.5"}>
                      {part.map((s) => (
                        <li key={s.id} data-row={s.id}>
                          <Row signal={s} copy={copy} locale={locale} />
                        </li>
                      ))}
                    </ul>
                  ),
              )}
            </section>
          )
        );
      })}
    </div>
  );
}

function Row({ signal: s, copy, locale }: { signal: Signal; copy: TowerCopy; locale: Locale }) {
  const { board, lift } = copy;
  const kind = liftKind(s);
  const closedAt = s.locked ? null : s.closedAt;
  return (
    <Link href={href(locale, `/signals/${s.id}`)} data-kind={kind} className={`row tone-${toneOf(s)}`}>
      <RowMark signal={s} />
      <span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="display text-3xl">{s.coin}</span>
          <Tags signal={s} copy={board} />
        </span>
        <span className="mt-1 block font-bold text-[var(--tone-text)]">{board.status[s.status]}</span>
      </span>
      <div className="row-extra">
        {s.locked ? (
          <span className="text-[#ffe08a]">{lift.opens}</span>
        ) : kind === "running" || kind === "waiting" ? (
          <Pull signal={s} copy={copy} />
        ) : (
          <Route signal={s} copy={copy} className="h-14 w-full max-w-60" />
        )}
      </div>
      <div className="row-end num">
        {s.locked ? null : kind === "running" || kind === "waiting" ? (
          <span className="display text-2xl">
            <PriceNow signal={s} copy={copy} />
          </span>
        ) : (
          <Result signal={s} copy={board} />
        )}
        <span className="block text-base text-muted">{closedAt ? when(closedAt) : `${board.words.posted} ${when(s.createdAt)}`}</span>
      </div>
    </Link>
  );
}

/** A running lift points the way it stands now: down while the price is on the stop side of the entry. */
function RowMark({ signal: s }: { signal: Signal }) {
  const kind = liftKind(s);
  const price = useSignalPrice(kind === "running" ? s.symbol : null);
  const low = !s.locked && price !== null && floorOf(s, price) < 0;
  return (
    <span className="row-mark" data-low={low || undefined}>
      {s.locked ? <Doors /> : <StateIcon kind={kind} className={`size-7 ${low ? "rotate-180" : ""}`} />}
    </span>
  );
}

function EmptyBuilding({ copy, locale }: { copy: TowerCopy; locale: Locale }) {
  return (
    <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_26rem]">
      <Tower signals={[]} shown={[]} picked={null} onPick={() => {}} copy={copy} />
      <div className="panel flex flex-col justify-center p-6 max-lg:order-first max-lg:mb-4 md:p-9">
        <h2 className="part-title">{copy.lift.empty.title}</h2>
        <p className="mt-3">{copy.lift.empty.text}</p>
        <Link href={href(locale, "/academy")} className="btn btn-solid mt-6 self-start">
          {copy.board.words.offButton}
        </Link>
      </div>
    </div>
  );
}
