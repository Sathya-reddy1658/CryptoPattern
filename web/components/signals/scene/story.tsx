"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, ViewTransition, type ReactNode } from "react";
import type { FullSignal, Locale, LockedSignal, SignalResponse } from "@/lib/contracts";
import { getSignal } from "@/lib/ui/api";
import type { signalsCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { BigTitle } from "@/components/home/lower/big-title";
import { href } from "@/lib/ui/i18n";
import { endingOf, whatIf } from "@/lib/ui/plan";
import { isOpen, priceText, signedPercent, when } from "@/lib/ui/signals";
import { accountStore, REFRESH } from "@/lib/ui/store";
import { Gold, Side, Where, type SceneCopy } from "./parts";
import { Scene, type Moment } from "./scene";
import { seenSignal } from "./use-board";
import { useSignalPrice } from "./use-price";
import "@/styles/signals.css";

type Detail = (typeof signalsCopy)["en"]["detail"];
interface Props {
  id: string;
  /** What a guest may see, from the server. */
  first: SignalResponse | "missing" | null;
  copy: SceneCopy;
  detail: Detail;
  patterns: Record<string, string>;
  locale: Locale;
}

export function SignalStory({ id, first, ...rest }: Props) {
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
      <div className="shell min-h-[80svh] pt-24">
        <Back locale={locale} text={words.back} />
        <h1 className="big mt-3">{got ? d.notFound : failed ? words.failed : words.loading}</h1>
        {failed && (
          <button type="button" className="btn btn-solid mt-6" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  const s = got.signal;
  return s.locked ? <Covered signal={s} {...rest} /> : <Story signal={s} opened={opened} {...rest} />;
}

const Back = ({ locale, text }: { locale: Locale; text: string }) => (
  <Link href={href(locale, "/signals")} className="link inline-flex min-h-11 items-center">
    {text}
  </Link>
);

type Inner = Omit<Props, "id" | "first">;

function Head({ signal: s, copy, locale }: { signal: FullSignal | LockedSignal; copy: SceneCopy; locale: Locale }) {
  return (
    <>
      <Back locale={locale} text={copy.board.words.back} />
      <h1 className="big sg-coin">
        {s.coin}
        <span className="sr-only"> {s.direction}</span> <small className="sg-coin-is">{copy.scene.coin}</small>
      </h1>
      <Side signal={s} copy={copy} />
      {/* With the live price the sentence grows by a line. The room for it is there from the start. */}
      <p className={`mt-3 max-w-[24ch] text-2xl font-bold leading-tight md:text-3xl ${!s.locked && isOpen(s) ? "max-md:min-h-[3.75em]" : ""}`}>
        <Where signal={s} copy={copy} />
      </p>
      <p className="mt-3 max-w-[40ch] text-base">{copy.scene.kind[s.direction]}</p>
    </>
  );
}

/** One part of the story. While it is in the middle of the screen, the scene stands at its moment. */
function Chapter({ n, on, title, children }: { n: number; on: boolean; title: string; children: ReactNode }) {
  return (
    <section data-part={n} data-on={on || undefined} className="sg-chapter">
      <h2 className="big-3">
        {title.split(/(?<=\.)\s+/).map((part) => (
          <Fragment key={part}>
            <span className="inline-block">{part}</span>{" "}
          </Fragment>
        ))}
      </h2>
      <div className="mt-4 max-w-[36ch] text-lg md:text-xl">{children}</div>
    </section>
  );
}

function Story({ signal: s, opened, copy, detail: d, patterns, locale }: Inner & { signal: FullSignal; opened: boolean }) {
  const { board, scene: w } = copy;
  const story = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(0);
  const [tryAt, setTryAt] = useState<number | null>(null);
  const open = isOpen(s);
  const events = useMemo(() => s.events.filter((e) => e.kind !== "created"), [s]);
  // Part 0 is the top of the page, 1 the reason, 2 the plan, then one for each event, then what it teaches.
  const moments = useMemo<Moment[]>(() => ["all", { at: s.createdAt, price: null }, { at: s.createdAt, price: null }, ...events.map((e) => ({ at: e.at, price: e.price })), "all"], [s, events]);

  useEffect(() => {
    const box = story.current;
    if (!box) return;
    // On a phone the scene covers the upper half, so the line that decides is lower.
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const watch = new IntersectionObserver(
      (seen) => {
        const now = seen.find((e) => e.isIntersecting);
        if (now) setPart(Number((now.target as HTMLElement).dataset.part));
      },
      { rootMargin: wide ? "-45% 0px -54% 0px" : "-70% 0px -29% 0px" },
    );
    box.querySelectorAll("[data-part]").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [moments]);

  const end = moments.length - 1;
  const at = Math.min(part, end);
  // Trying a price only makes sense while the scene shows the present.
  const canTry = open && (at === 0 || at === end);
  const price = useSignalPrice(tryAt === null ? null : s.symbol);
  const guess = canTry && tryAt !== null ? whatIf(s, tryAt, price, w) : null;
  const pattern = s.pattern && patterns[s.pattern] ? { to: `/academy/patterns/${s.pattern}`, name: patterns[s.pattern], ...w.lesson } : { to: "/academy/follow-a-signal", ...w.follow };
  const paper = open ? w.practise : w.study;
  return (
    <>
      <div ref={story} className="sg-story">
        <ViewTransition name={`signal-${s.id}`} share="step-in" default="none">
          <div className="sg-stage">
            <Scene signal={s} moment={moments[at]} tryAt={canTry ? tryAt : null} onTry={canTry ? setTryAt : undefined} timeline={!open} copy={copy} />
            {guess && (
              <p role="status" className="sg-say">
                {guess.text}
              </p>
            )}
            {opened && <Gold open />}
          </div>
        </ViewTransition>
        <header data-part={0} className="sg-head">
          <Head signal={s} copy={copy} locale={locale} />
          {s.resultAfterFees !== null && (
            <p className="num sg-number mt-3">
              {signedPercent(s.resultAfterFees)}
              <small>{w.result}</small>
            </p>
          )}
          <Link href={`${href(locale, "/paper-trading")}?signal=${s.id}`} className="btn btn-solid mt-6">
            {paper.title}
          </Link>
          <p className="mt-3 text-base">{board.education}</p>
          <details className="max-w-[42ch] text-base">
            <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold">{w.read[0]}</summary>
            <p>{w.read[1]}</p>
          </details>
        </header>
        <div className="sg-chapters">
          <Chapter n={1} on={part === 1} title={w.why}>
            <p>{s.reason}</p>
            <p className="num mt-3 text-base text-muted">
              {when(s.createdAt)}. {w.posted}
            </p>
          </Chapter>
          <Chapter n={2} on={part === 2} title={w.plan}>
            <p>{w.planText}</p>
            <p className="mt-3 text-base">{w.terms}</p>
            {s.status === "waiting" && <p className="mt-3 font-semibold text-gold">{fill(d.expires, { time: when(s.expiresAt) })}</p>}
            {open && (
              <>
                <h3 className="mt-6">{w.missed.title}</h3>
                <p className="mt-1">{w.missed.text}</p>
                <h3 className="mt-6">{d.size.title}</h3>
                <p className="mt-1">{d.size.text}</p>
                <Link href={`${href(locale, d.size.href)}?entry=${s.entry}&stop=${s.stop}`} className="link inline-flex min-h-11 items-center">
                  {d.size.button}
                </Link>
              </>
            )}
          </Chapter>
          {events.map((e, i) => (
            <Chapter key={e.sequence + e.kind} n={i + 3} on={part === i + 3} title={w.events[e.kind]}>
              <p className="num">
                {e.price && <strong className="display mr-3 text-3xl">{priceText(e.price)}</strong>}
                <span className="text-muted">{when(e.at)}</span>
              </p>
              {(e.kind === "tp1" || e.kind === "tp2") && <p className="mt-2">{w.stopMoves[e.kind]}</p>}
              {e.text && <p className="mt-2">{e.text}</p>}
              {e.unclear && <p className="mt-2 text-gold">{d.unclear}</p>}
            </Chapter>
          ))}
          <Chapter n={end} on={part === end} title={open ? w.nowTitle : w.learnTitle}>
            <p>{w.lessons[endingOf(s)]}</p>
            <details className="mt-4 text-base">
              <summary className="flex min-h-11 items-center font-semibold">{board.words.record}</summary>
              <p>{d.log}</p>
              <p className="mt-2 break-all text-muted">{s.events.at(-1)?.hash}</p>
            </details>
          </Chapter>
        </div>
      </div>
      <section aria-labelledby="next" className="sg-next">
        <div className="shell">
          <BigTitle id="next" text={w.next} />
        </div>
        <ul className="sg-rows mt-10">
          {[
            { to: `/paper-trading?signal=${s.id}`, title: paper.title, text: paper.text },
            { to: pattern.to, title: pattern.title, text: `${pattern.name}. ${pattern.text}` },
          ].map((x) => (
            <li key={x.to}>
              <Link href={href(locale, x.to)} className="sg-row">
                <span className="shell sg-row-in sg-row-two">
                  <span className="sg-row-coin">{x.title}</span>
                  <span className="text-lg font-semibold">{x.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** A signal this person may not read yet. The gold is the same on every one, and the page holds none of its numbers. */
function Covered({ signal: s, copy, patterns, detail: d, locale }: Inner & { signal: LockedSignal }) {
  const { board, scene: w } = copy;
  return (
    <div className="sg-hero sg-covered">
      <ViewTransition name={`signal-${s.id}`} share="step-in" default="none">
        <div role="img" aria-label={w.sealedAlt} className="sg-hero-scene">
          <Gold />
        </div>
      </ViewTransition>
      <div className="shell sg-hero-top">
        <Head signal={s} copy={copy} locale={locale} />
      </div>
      <div className="shell sg-hero-low">
        <h2 className="text-2xl">{w.behind}</h2>
        <ul className="mt-3 flex max-w-md flex-wrap gap-2">
          {w.behindList.map((x) => (
            <li key={x} className="sg-under">
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex max-w-md flex-wrap items-center gap-x-7 gap-y-2">
          <Link href={href(locale, "/pro")} className="btn btn-solid">
            {board.locked.button}
          </Link>
          <Link href={href(locale, "/signals")} className="link inline-flex min-h-11 items-center">
            {w.seeClosed}
          </Link>
        </div>
        {s.pattern && patterns[s.pattern] && (
          <p className="mt-3">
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
