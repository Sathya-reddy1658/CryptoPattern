"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, ViewTransition, type ReactNode } from "react";
import type { FullSignal, Locale, LockedSignal, SignalResponse } from "@/lib/contracts";
import { getSignal } from "@/lib/ui/api";
import type { signalsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { endingOf } from "@/lib/ui/lift";
import { isOpen, priceText, when } from "@/lib/ui/signals";
import { accountStore, REFRESH } from "@/lib/ui/store";
import { Doors, PriceNow, Pull, Result, StateWord, Tags, toneOf, type TowerCopy } from "./parts";
import "@/styles/signals.css";
import { Stage, type Moment } from "./stage";
import { seenSignal } from "./use-board";

type Detail = (typeof signalsCopy)["en"]["detail"];
interface Props {
  id: string;
  /** What a guest may see, from the server. */
  first: SignalResponse | "missing" | null;
  copy: TowerCopy;
  detail: Detail;
  patterns: Record<string, string>;
  locale: Locale;
}

export function SignalRide({ id, first, ...rest }: Props) {
  const { copy, detail: d, locale } = rest;
  const { words } = copy.board;
  const { pro, signedIn } = accountStore.use();
  const [got, setGot] = useState(() => seenSignal(id) ?? first);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState(false);
  const wasLocked = useRef(false);

  // Leaving PRO or signing out takes the numbers away at once, before the server has answered again.
  const who = `${signedIn}${pro}`;
  const [seenAs, setSeenAs] = useState(who);
  if (who !== seenAs) {
    setSeenAs(who);
    if (!signedIn || !pro) setGot(first);
  }

  const load = useCallback(async () => {
    try {
      const next = (await getSignal(id)) ?? "missing";
      if (next !== "missing" && !next.signal.locked && wasLocked.current) setOpened(true);
      wasLocked.current = next !== "missing" && next.signal.locked;
      // The same answer again must not restart the chart.
      setGot((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [id]);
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
  }, [load, who]);

  if (!got || got === "missing")
    return (
      <div className="min-h-[70svh]">
        <Back locale={locale} text={words.back} />
        <h1 className="lesson-title mt-3">{got ? d.notFound : failed ? words.failed : words.loading}</h1>
        {failed && (
          <button type="button" className="btn btn-solid mt-6" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  const s = got.signal;
  return s.locked ? <Sealed signal={s} {...rest} /> : <Ride signal={s} opened={opened} {...rest} />;
}

const Back = ({ locale, text }: { locale: Locale; text: string }) => (
  <Link href={href(locale, "/signals")} className="link inline-flex min-h-11 items-center">
    {text}
  </Link>
);

type Inner = Omit<Props, "id" | "first">;

function Head({ signal: s, copy, locale }: { signal: FullSignal | LockedSignal; copy: TowerCopy; locale: Locale }) {
  return (
    <>
      <Back locale={locale} text={copy.board.words.back} />
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="!text-[clamp(3.4rem,2.4rem+4vw,6rem)]">
          {s.coin}
          <span className="sr-only"> {s.direction}</span>
        </h1>
        <span className="flex flex-wrap gap-2">
          <Tags signal={s} copy={copy.board} />
        </span>
      </div>
      <p className="mt-2 text-xl">
        <StateWord signal={s} copy={copy.board} />
      </p>
      <p className="num text-muted">
        {copy.board.words.posted} {when(s.createdAt)}
      </p>
    </>
  );
}

/** One part of the story. While it is in the middle of the screen, the chart and the lift stand at its moment. */
function Chapter({ n, on, title, children }: { n: number; on: boolean; title: ReactNode; children: ReactNode }) {
  return (
    <section data-part={n} data-on={on || undefined} className="chapter">
      <h2 className="part-title">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Ride({ signal: s, opened, copy, detail: d, patterns, locale }: Inner & { signal: FullSignal; opened: boolean }) {
  const { board, lift } = copy;
  const story = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(0);
  const open = isOpen(s);
  const events = useMemo(() => s.events.filter((e) => e.kind !== "created"), [s]);
  // Part 0 is the top of the page, 1 the setup, 2 the plan, then one for each event, then what it teaches.
  const moments = useMemo<Moment[]>(() => ["all", { at: s.createdAt, price: null }, { at: s.createdAt, price: null }, ...events.map((e) => ({ at: e.at, price: e.price })), "all"], [s, events]);

  useEffect(() => {
    const box = story.current;
    if (!box) return;
    // On a phone the chart covers the upper half, so the line that decides is lower.
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const watch = new IntersectionObserver(
      (seen) => {
        const now = seen.find((e) => e.isIntersecting);
        if (now) setPart(Number((now.target as HTMLElement).dataset.part));
      },
      { rootMargin: wide ? "-45% 0px -54% 0px" : "-68% 0px -31% 0px" },
    );
    box.querySelectorAll("[data-part]").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [moments]);

  const end = moments.length - 1;
  const pattern = s.pattern && patterns[s.pattern] ? { to: `/academy/patterns/${s.pattern}`, name: patterns[s.pattern], ...lift.lesson } : { to: "/academy/follow-a-signal", ...lift.follow };
  const paper = open ? lift.practise : lift.study;
  return (
    <div className={`tone-${toneOf(s)}`}>
      <div ref={story} className="ride">
        <ViewTransition name={`lift-${s.id}`} share="step-in" default="none">
          <div className="ride-stage">
            <Stage signal={s} moment={moments[Math.min(part, end)]} copy={copy} />
            {opened && <Doors open />}
          </div>
        </ViewTransition>
        <header data-part={0} className="ride-head">
          <Head signal={s} copy={copy} locale={locale} />
          <div className="mt-5 max-w-md">
            {open ? (
              <>
                <p className="num">
                  <span className="block text-muted">{board.words.now}</span>
                  <span className="display text-4xl">
                    <PriceNow signal={s} copy={copy} />
                  </span>
                </p>
                <div className="mt-3">
                  <Pull signal={s} copy={copy} />
                </div>
              </>
            ) : s.resultAfterFees === null ? (
              <p className="text-lg text-muted">{lift.never}</p>
            ) : (
              <Result signal={s} copy={board} big />
            )}
          </div>
          <p className="mt-4 text-base text-muted">{board.education}</p>
          <Link href={`${href(locale, "/paper-trading")}?signal=${s.id}`} className="btn btn-solid mt-4">
            {open ? board.words.paper : board.words.study}
          </Link>
        </header>
        <div className="ride-story">
          <Chapter n={1} on={part === 1} title={lift.chapters.setup}>
            <p className="lead">{s.reason}</p>
            <p className="mt-3 text-muted">{lift.posted}</p>
          </Chapter>
          <Chapter n={2} on={part === 2} title={d.levels}>
            <p>{lift.planText}</p>
            <dl className="num mt-5 grid gap-2">
              {[
                { name: "TP3", value: s.targets[2], note: d.tp3, tone: "up" },
                { name: "TP2", value: s.targets[1], note: d.tp2, tone: "up" },
                { name: "TP1", value: s.targets[0], note: d.tp1, tone: "up" },
                { name: board.names.entry, value: s.entry, note: d.entry, tone: "gold" },
                { name: board.names.stop, value: s.stop, note: d.stop, tone: "down" },
              ].map((r) => (
                <div key={r.name} className={`plan-floor tone-${r.tone}`}>
                  <dt className="font-bold text-[var(--tone-text)]">{r.name}</dt>
                  <dd className="text-lg font-bold">{priceText(r.value)}</dd>
                  <dd className="text-base text-muted">{r.note.replace(/^TP\d: /, "")}</dd>
                </div>
              ))}
            </dl>
            {s.currentStop && s.currentStop !== s.stop && (
              <p className="num mt-4 font-semibold">
                {d.stopNow}: {priceText(s.currentStop)}
              </p>
            )}
            {s.status === "waiting" && <p className="mt-4 text-gold">{fill(d.expires, { time: when(s.expiresAt) })}</p>}
            {open && (
              <div className="mt-7 border-l-4 border-gold pl-5">
                <h3>{d.size.title}</h3>
                <p className="mt-1">{d.size.text}</p>
                <Link href={`${href(locale, d.size.href)}?entry=${s.entry}&stop=${s.stop}`} className="link inline-flex min-h-11 items-center">
                  {d.size.button}
                </Link>
                <h3 className="mt-4">{d.missed.title}</h3>
                <p className="mt-1">{d.missed.text}</p>
              </div>
            )}
          </Chapter>
          {events.map((e, i) => (
            <Chapter key={e.sequence + e.kind} n={i + 3} on={part === i + 3} title={d.events[e.kind]}>
              <p className="num text-lg">
                {e.price && <strong className="display mr-3 text-3xl">{priceText(e.price)}</strong>}
                <span className="text-muted">{when(e.at)}</span>
              </p>
              {e.kind === "tp1" && <p className="mt-2">{lift.stopMoved.entry}</p>}
              {e.kind === "tp2" && <p className="mt-2">{lift.stopMoved.tp1}</p>}
              {e.text && <p className="lead mt-2">{e.text}</p>}
              {e.unclear && <p className="mt-2 text-gold">{d.unclear}</p>}
            </Chapter>
          ))}
          <Chapter n={end} on={part === end} title={open ? lift.chapters.now : lift.chapters.learn}>
            <p className="lead">{lift.lessons[endingOf(s)]}</p>
            <details className="mt-4 text-muted">
              <summary className="flex min-h-11 items-center font-semibold">{board.words.record}</summary>
              <p>{d.log}</p>
              <p className="mt-2 break-all text-base">{s.events.at(-1)?.hash}</p>
            </details>
          </Chapter>
        </div>
      </div>
      <section aria-labelledby="next" className="mt-20">
        <h2 id="next">{lift.chapters.next}</h2>
        <div className="mt-7 grid gap-4 md:grid-cols-[1.25fr_1fr]">
          <Link href={`${href(locale, "/paper-trading")}?signal=${s.id}`} className="next-door next-door-paper">
            <span className="display text-3xl md:text-4xl">{paper.title}</span>
            <span className="mt-2 block text-lg">{paper.text}</span>
          </Link>
          <Link href={href(locale, pattern.to)} className="next-door">
            <span className="display text-3xl md:text-4xl">{pattern.title}</span>
            <span className="mt-2 block text-lg">{pattern.text}</span>
            <span className="link mt-3 inline-block">{pattern.name}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

/** A signal this person may not read yet. The doors are the same for every one, and the page holds none of its numbers. */
function Sealed({ signal: s, copy, patterns, detail: d, locale }: Inner & { signal: LockedSignal }) {
  const { board, lift } = copy;
  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
      <ViewTransition name={`lift-${s.id}`} share="step-in" default="none">
        <div role="img" aria-label={lift.sealedAlt} className="vault-doors">
          <Doors />
        </div>
      </ViewTransition>
      <div>
        <Head signal={s} copy={copy} locale={locale} />
        <h2 className="part-title mt-8">{board.locked.title}</h2>
        <p className="lead mt-2">{board.locked.text}</p>
        <h3 className="mt-7">{lift.behind}</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {lift.behindList.map((x) => (
            <li key={x} className="gold-edge px-4 py-2 font-semibold">
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
          <Link href={href(locale, "/pro")} className="btn btn-solid">
            {board.locked.button}
          </Link>
          <Link href={href(locale, "/results")} className="link inline-flex min-h-11 items-center">
            {lift.seeClosed}
          </Link>
        </div>
        {s.pattern && patterns[s.pattern] && (
          <p className="mt-6">
            {d.learn}:{" "}
            <Link href={href(locale, `/academy/patterns/${s.pattern}`)} className="link">
              {patterns[s.pattern]}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
