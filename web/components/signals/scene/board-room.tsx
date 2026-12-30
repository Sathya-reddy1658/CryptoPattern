"use client";

import { Lit, Title } from "@/components/ui/lit";
import { litLines } from "@/lib/ui/lit-words";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition, type CSSProperties } from "react";
import { BigTitle } from "@/components/home/lower/big-title";
import type { BoardWords } from "@/components/signals/board";
import type { Candle, FullSignal, Locale, Signal, SignalTab } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { moveFrom, whatIf, type WhatIf } from "@/lib/ui/plan";
import { usePrices } from "@/lib/ui/prices";
import type { SceneWords } from "@/lib/ui/scene-words";
import { signedPercent, tabOf, when } from "@/lib/ui/signals";
import { Gold, PriceNow, resultText, Road, Side, Where, type SceneCopy } from "./parts";
import { Scene } from "./scene";
import { useBoard, type BoardData } from "./use-board";
import { Awake, usePriceSource, useSignalPrice } from "./use-price";
import { useSlide } from "./use-slide";
import "@/styles/signals.css";

const LATE = 10 * 60_000;
/** Finished rows shown at first, and added with each "Load more". */
const STEP = 8;
/** The first screen explains itself once per visit, not again after every way back to the board. */
let explained = false;
const GROUPS = ["active", "waiting", "closed"] as const;

export function BoardRoom({ copy: board, scene, locale, first }: { copy: BoardWords; scene: SceneWords; locale: Locale; first: BoardData | null }) {
  const { words } = board;
  const copy = useMemo<SceneCopy>(() => ({ board, scene }), [board, scene]);
  const { signals, shown, meta, failed, filter, setFilter, load, more, hasMore } = useBoard(first);
  const { coins } = usePrices();
  const [chosen, setChosen] = useState<string | null>(null);
  const [closed, setClosed] = useState(STEP);
  const [late, setLate] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const checkedAt = meta?.checkedAt ?? null;
  useSlide(list, JSON.stringify(filter) + closed);

  useEffect(() => {
    const look = () => setLate(checkedAt !== null && Date.now() - Date.parse(checkedAt) > LATE);
    const start = setTimeout(look, 4000);
    const every = setInterval(look, 60_000);
    return () => {
      clearTimeout(start);
      clearInterval(every);
    };
  }, [checkedAt]);

  if (!meta)
    return (
      <div className="shell min-h-[80svh] pt-28" role="status">
        <h1 className="big">{failed ? words.failed : words.loading}</h1>
        {failed && (
          <button type="button" className="btn btn-solid mt-8" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  const { counts } = meta;
  const total = counts.active + counts.waiting + counts.closed;
  if (!filter.status && !filter.symbol && !filter.direction && total === 0) return <Empty copy={copy} locale={locale} />;

  // The scene shows one open signal. When none can be shown, it shows the last one that ended.
  const running = signals.filter((s) => tabOf(s.status) !== "closed");
  const choice = running.some((s) => !s.locked) ? running : [...signals.filter((s) => tabOf(s.status) === "closed" && s.status !== "cancelled").slice(0, 1), ...running];
  // A trade that is still between its first two lines is the easiest one to begin with.
  const pick = choice.find((s) => s.id === chosen) ?? choice.find((s) => !s.locked && s.status === "active") ?? choice.find((s) => !s.locked) ?? choice[0];
  // The newest finished trade, won or lost, so nobody is shown a picked winner.
  const lesson = signals.find((s) => tabOf(s.status) === "closed" && s.status !== "cancelled");
  const tabs: [SignalTab | undefined, string, number][] = [[undefined, words.all, total], ...GROUPS.map((t): [SignalTab, string, number] => [t, board.tabs[t], counts[t]])];
  const coinsHere = [...new Set([...coins, ...signals.map((s) => s.coin)])];
  const change = (next: typeof filter) => {
    setFilter({ ...filter, ...next });
    setClosed(STEP);
  };
  const [open, over] = [shown.filter((s) => tabOf(s.status) !== "closed"), shown.filter((s) => tabOf(s.status) === "closed")];
  const [clear, covered] = [open.filter((s) => !s.locked), open.filter((s) => s.locked)];
  const title = [counts.active && fill(scene.counts.running, { n: counts.active }), counts.waiting && fill(scene.counts.waiting, { n: counts.waiting })].filter(Boolean).join(" ") || scene.counts.none;
  const button = (hasMore || over.length > closed) && (
    <button
      type="button"
      className="btn btn-line mt-10"
      onClick={() => {
        setClosed(closed + STEP);
        if (hasMore) void more();
      }}
    >
      {board.loadMore}
    </button>
  );
  return (
    <>
      {pick && <Hero key={pick.id} signal={pick} choice={choice} intro={chosen === null} lesson={lesson?.id ?? null} onPick={setChosen} copy={copy} locale={locale} />}
      <div ref={list} className="relative">
        <section aria-labelledby="open-title" className="sg-open">
          <div className="shell">
            <BigTitle id="open-title" text={title} />
            <p className="lead mt-5 max-w-[44ch]">{scene.openSub}</p>
            <details className="mt-4">
              <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold">{scene.filter}</summary>
              <div className="mt-3 flex items-center gap-x-6 gap-y-3 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 max-md:pb-1 md:flex-wrap [&>*]:shrink-0">
                <div role="group" aria-label={scene.state} className="flex gap-1.5">
                  {tabs.map(([id, name, n]) => (
                    <button key={name} type="button" className="chip num whitespace-nowrap" aria-pressed={filter.status === id} onClick={() => change({ status: id })}>
                      {name} {n}
                    </button>
                  ))}
                </div>
                <div role="group" aria-label={scene.direction} className="flex gap-1.5">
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
            </details>
            {failed && (
              <p role="alert" className="mt-4 font-semibold text-gold">
                {words.failed}
              </p>
            )}
            {shown.length === 0 && (
              <div className="mt-12 max-w-xl">
                <h3 className="big-3">{board.noMatch.title}</h3>
                <p className="lead mt-3">{board.noMatch.text}</p>
                <button type="button" className="btn btn-line mt-5" onClick={() => setFilter({})}>
                  {board.noMatch.button}
                </button>
              </div>
            )}
          </div>
          <ul className="sg-rows mt-8">
            {clear.map((s) => (
              <li key={s.id} data-row={s.id}>
                {!s.locked && <OpenRow signal={s} copy={copy} locale={locale} />}
              </li>
            ))}
          </ul>
          {covered.length > 0 && (
            <div className="shell mt-14">
              <h3 className="big-3 text-gold">{fill(scene.wall[0], { n: covered.length, all: open.length })}</h3>
              <p className="lead mt-3 max-w-[44ch]">{scene.wall[1]}</p>
              <ul className="sg-wall mt-7">
                {covered.map((s) => (
                  <li key={s.id} data-row={s.id}>
                    <Door signal={s} copy={copy} locale={locale} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="shell mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
            <SourceLine words={scene} />
            <p className={`num ${late || !checkedAt ? "font-semibold text-gold" : "text-muted"}`}>
              {checkedAt ? fill(scene.checked, { time: when(checkedAt) }) : words.never} {late && words.late}
            </p>
          </div>
          {over.length === 0 && <div className="shell">{button}</div>}
        </section>
        {over.length > 0 && (
          <>
            <section aria-labelledby="over-title" className="sg-over">
              <div className="shell">
                <BigTitle id="over-title" text={scene.finished} />
                <p className="lead mt-5 max-w-[44ch]">{scene.finishedSub}</p>
                <ul className="sg-ledger mt-10">
                  {over.slice(0, closed).map((s) => (
                    <li key={s.id} data-row={s.id}>
                      {!s.locked && <OverRow signal={s} copy={copy} locale={locale} />}
                    </li>
                  ))}
                </ul>
                {button}
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}

const running = (list: Signal[]) => list.every((s) => tabOf(s.status) !== "closed");

/** One signal, as large as the screen. Drag its price and read what the plan does. */
function Hero({ signal: s, choice, intro, lesson, onPick, copy, locale }: { signal: Signal; choice: Signal[]; intro: boolean; lesson: string | null; onPick: (id: string) => void; copy: SceneCopy; locale: Locale }) {
  const w = copy.scene;
  const [tryAt, setTryAt] = useState<number | null>(null);
  const [steps, setSteps] = useState(() => intro && !explained && s.status === "active" && !s.locked);
  const box = useRef<HTMLElement>(null);
  const [awake, setAwake] = useState(true);
  const price = useSignalPrice(s.locked || tryAt === null ? null : s.symbol);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setAwake(e.isIntersecting), { rootMargin: "20%" });
    if (box.current) watch.observe(box.current);
    explained = true;
    return () => watch.disconnect();
  }, []);
  const drag = (at: number | null) => {
    setSteps(false);
    setTryAt(at);
  };
  const guess = !s.locked && tryAt !== null ? whatIf(s, tryAt, price, w) : null;
  return (
    <Awake value={awake}>
      <section ref={box} className={`sg-hero ${steps ? "sg-intro" : ""}`}>
        <ViewTransition name={`signal-${s.id}`} share="step-in" default="none">
          <div className="sg-hero-scene">
            {s.locked ? (
              <Gold />
            ) : (
              <>
                <Scene signal={s} tryAt={tryAt} onTry={drag} copy={copy} />
                <p className="sg-key">{w.key}</p>
              </>
            )}
          </div>
        </ViewTransition>
        <div className="shell sg-hero-top">
          <h1 className="big sg-title">
            {litLines(w.hero).map((line) => (
              <span key={line} className="sg-title-line">
                <Lit text={line} />{" "}
              </span>
            ))}
          </h1>
          <p className="lead mt-4 max-w-[36ch] max-md:mt-2 max-md:text-base">{w.sub}</p>
        </div>
        <div className="shell sg-hero-low">
          <div className="sg-read">
            {guess && !s.locked ? (
              <Guess guess={guess} signal={s} words={w} />
            ) : (
              <div>
                <div className="sg-who">
                  <h2 className="big-3">
                    {s.coin} <small className="sg-coin-is">{w.coin}</small>
                  </h2>
                  <Side signal={s} copy={copy} />
                </div>
                <div className="sg-tell mt-2 max-w-[30ch] text-xl font-bold md:text-2xl">
                  {steps &&
                    [w.steps.price, w.steps[s.direction], w.steps.stop, w.steps.targets].map((text, i) => (
                      <p key={text} aria-hidden className="sg-step" style={{ "--i": i } as CSSProperties}>
                        {fill(text, { coin: s.coin })}
                      </p>
                    ))}
                  <p>
                    <Where signal={s} copy={copy} />
                    {!s.locked && s.resultAfterFees !== null && ` ${resultText(s, w)} ${w.result}.`}
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={href(locale, lesson ? `/signals/${lesson}` : "/how-to-use")} className="btn btn-solid sg-fresh">
              <small>{w.fresh[0]}</small> {w.fresh[1]}
            </Link>
            <Link href={s.locked ? href(locale, "/pro") : href(locale, `/signals/${s.id}`)} className="link inline-flex min-h-11 items-center">
              {s.locked ? copy.board.locked.button : w.inside}
            </Link>
            {lesson && (
              <Link href={href(locale, "/how-to-use")} className="link inline-flex min-h-11 items-center">
                {w.how}
              </Link>
            )}
            <span className="max-w-[30ch] text-base">{copy.board.education}</span>
          </div>
          <p className="mt-5 text-base">
            <strong id="choose">{running(choice) ? w.choose : w.chooseAny}</strong> {w.arrows}
          </p>
          <div role="group" aria-labelledby="choose" className="sg-choice">
            {choice.map((c) => (
              <button key={c.id} type="button" aria-pressed={c.id === s.id} onClick={() => onPick(c.id)} className={c.locked ? "sg-choice-gold" : ""}>
                {c.coin}
                <span aria-hidden>{c.direction === "long" ? "▲" : "▼"}</span>
                <span className="sr-only">
                  {c.direction} {c.timeframe} {c.locked ? copy.board.locked.badge : ""}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </Awake>
  );
}

function OpenRow({ signal: s, copy, locale }: { signal: FullSignal; copy: SceneCopy; locale: Locale }) {
  return (
    <Link href={href(locale, `/signals/${s.id}`)} className="sg-row">
      <span className="shell sg-row-in">
        <span>
          <span className="sg-row-coin">{s.coin}</span>
          <Side signal={s} copy={copy} />
        </span>
        <span className="sg-row-now">
          <Where signal={s} copy={copy} />
        </span>
        <span className="sg-row-price num">
          <PriceNow signal={s} />
          <Road signal={s} copy={copy} />
        </span>
      </span>
    </Link>
  );
}

/** A locked signal: a dark field with the coin on it. Every one looks the same, whatever is behind it. */
function Door({ signal: s, copy, locale }: { signal: Signal; copy: SceneCopy; locale: Locale }) {
  const w = copy.scene;
  return (
    <Link href={href(locale, `/signals/${s.id}`)} className="sg-door">
      <Gold />
      <span className="sg-door-words">
        <span className="sg-row-coin">{s.coin}</span>
        <span className="font-semibold">
          {s.direction === "long" ? `▲ ${w.longShort}` : `▼ ${w.shortShort}`}
        </span>
        <span>{tabOf(s.status) === "waiting" ? w.where.waiting : w.where.running}</span>
        {s.example && <span className="tag tag-example mt-1.5 justify-self-start">{copy.board.example}</span>}
        <span className="sr-only">{w.sealedAlt}</span>
      </span>
    </Link>
  );
}

/** A finished trade as a bar from the middle: right is money made, left is money lost, after fees. */
function OverRow({ signal: s, copy, locale }: { signal: FullSignal; copy: SceneCopy; locale: Locale }) {
  const r = s.resultAfterFees;
  return (
    <Link href={href(locale, `/signals/${s.id}`)} data-result={r === null ? "none" : r < 0 ? "loss" : "win"} className="sg-end">
      <span>
        <span className="sg-row-coin">{s.coin}</span>
        <span className="flex flex-wrap items-center gap-x-3 text-base font-semibold">
          {s.direction === "long" ? `▲ ${copy.scene.longShort}` : `▼ ${copy.scene.shortShort}`}
          {s.example && <span className="tag tag-example">{copy.board.example}</span>}
        </span>
      </span>
      <span className="text-lg font-semibold">
        <Where signal={s} copy={copy} />
        <span className="num block text-base font-normal">{s.closedAt && when(s.closedAt)}</span>
      </span>
      <span aria-hidden className="sg-bar">
        {r !== null && <i style={{ "--r": Math.min(1, Math.abs(r) / 0.06).toFixed(3) } as CSSProperties} />}
      </span>
      <span className="num sg-end-number">
        {resultText(s, copy.scene)}
        {r !== null && <span className="block text-base font-normal">{copy.scene.result}</span>}
      </span>
    </Link>
  );
}

function SourceLine({ words: w }: { words: SceneWords }) {
  const source = usePriceSource();
  return (
    <p className={`flex items-center gap-3 pl-1 font-semibold ${source === "none" ? "text-gold" : source === "live" ? "text-up" : ""}`}>
      {source === "live" && <span aria-hidden className="live-dot" />}
      {source === "live" ? w.live : source === "polled" ? w.polled : w.paused}
    </p>
  );
}

const PATH = [97.2, 98.1, 97.4, 98.8, 99.6, 98.7, 97.6, 96.9, 97.8, 98.9, 99.8, 100.9, 100.2, 99.3, 98.6, 99.5, 100.4, 101.3, 102.2, 101.4, 100.6, 101.1, 102.0, 102.9, 102.3, 103.1];
const DRAWN: Candle[] = PATH.slice(1).map((close, i) => ({ openTime: i, open: PATH[i], close, high: Math.max(PATH[i], close) + 0.35 + (i % 3) * 0.2, low: Math.min(PATH[i], close) - 0.3 - (i % 4) * 0.15, volume: 0 }));
/** Not a signal: a drawing with round numbers, for the time before the first one. It has no coin and leads to no page. */
const DRAWING: FullSignal = {
  id: "drawing", example: true, symbol: "", coin: "", direction: "long", timeframe: "4h", pattern: null, status: "active", createdAt: "1970-01-01T00:00:00.000Z",
  locked: false, entry: "100.0", stop: "95.0", targets: ["105.0", "110.0", "115.0"], reason: "", expiresAt: "1970-01-01T00:00:00.000Z", marketPriceAtPost: null, currentStop: "95.0",
  filledAt: "1970-01-01T00:00:00.000Z", fillPrice: "100.0", closedAt: null, resultAfterFees: null, feesRate: 0, events: [],
};

function Empty({ copy, locale }: { copy: SceneCopy; locale: Locale }) {
  const w = copy.scene;
  const [tryAt, setTryAt] = useState<number | null>(null);
  const guess = tryAt === null ? null : whatIf(DRAWING, tryAt, null, w);
  return (
    <section className="sg-hero">
      <div className="sg-hero-scene">
        <Scene signal={DRAWING} made={DRAWN} tryAt={tryAt} onTry={setTryAt} copy={copy} />
      </div>
      <div className="shell sg-hero-top">
        <h1 className="big sg-title"><Title>{w.empty.title}</Title></h1>
        <p className="lead mt-4 max-w-[30ch]">{w.empty.text}</p>
      </div>
      <div className="shell sg-hero-low">
        <div className="sg-read">
          {guess ? (
            <Guess guess={guess} signal={DRAWING} words={w} />
          ) : (
            <div>
              <span className="tag tag-example">{copy.board.example}</span>
              <p className="mt-2 max-w-[24ch] text-xl font-bold md:text-2xl">{w.dragLong}</p>
              <p className="mt-1">{w.empty.note}</p>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href={href(locale, "/how-to-use")} className="btn btn-solid">
            {w.how}
          </Link>
          <span className="max-w-[30ch] text-base">{copy.board.education}</span>
        </div>
      </div>
    </section>
  );
}

/** What the plan does at the price under the finger. */
function Guess({ guess, signal: s, words: w }: { guess: WhatIf; signal: FullSignal; words: SceneWords }) {
  return (
    <div>
      {guess.on && (
        <p className="num sg-number">
          {signedPercent(moveFrom(s, guess.price), 1)}
          <small>{w.fromEntry}</small>
        </p>
      )}
      <p className="mt-2 max-w-[30ch] text-xl font-bold md:text-2xl">{guess.text}</p>
    </div>
  );
}
