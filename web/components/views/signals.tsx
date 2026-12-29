import Link from "next/link";
import { Suspense } from "react";
import { Results } from "@/components/results/results";
import { Board, type BoardWords } from "@/components/signals/board";
import { SignalDetail } from "@/components/signals/detail";
import type { Locale } from "@/lib/contracts";
import { academyCopy, resultsCopy, signalsCopy } from "@/lib/ui/copy";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { patternCards } from "@/lib/ui/pattern-cards";
import { signalWords } from "@/lib/ui/signals";

function boardCopy(locale: Locale): BoardWords {
  const home = homeCopy[locale].scene5Signals;
  const { list, detail } = signalsCopy[locale];
  return {
    words: signalWords[locale],
    names: { entry: home.card.entry, stop: home.card.stop },
    status: home.status,
    events: detail.events,
    locked: home.locked,
    example: homeCopy[locale].common.exampleLabel,
    education: homeCopy[locale].common.educationLine,
    why: detail.reason,
    replay: academyCopy[locale].lesson.replay,
    checked: list.checked,
    tabs: list.tabs,
    directions: { long: home.filters.long, short: home.filters.short },
    loadMore: list.loadMore,
    noMatch: list.noMatch,
    quiet: { title: signalWords[locale].off, text: signalWords[locale].offText },
  };
}

export function SignalsView({ locale }: { locale: Locale }) {
  const { list } = signalsCopy[locale];
  return (
    <div data-room="signals" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1.7fr_1fr] lg:items-end">
          <div>
            <h1 className="max-w-[16ch] !text-[clamp(2.6rem,1.5rem+4.4vw,5.2rem)]">{list.hero}</h1>
            <p className="lead mt-6 max-w-[46ch]">{list.sub}</p>
          </div>
          <aside className="border-l-4 border-gold pl-5">
            <h2 className="text-xl">{list.first.title}</h2>
            <p className="mt-1">{list.first.text}</p>
            <Link href={href(locale, list.first.href)} className="link inline-flex min-h-11 items-center">
              {list.first.button}
            </Link>
          </aside>
        </div>
        <Board copy={boardCopy(locale)} locale={locale} />
      </div>
    </div>
  );
}

export function SignalView({ locale }: { locale: Locale }) {
  return (
    <div data-room="signals" className="room-light">
      <div className="shell min-h-[80svh] pb-28 pt-28 md:pt-36">
        <Suspense fallback={<h1 className="lesson-title">{signalWords[locale].loading}</h1>}>
          <SignalDetail copy={boardCopy(locale)} detail={signalsCopy[locale].detail} patterns={Object.fromEntries(patternCards(locale).map((p) => [p.slug, p.name]))} locale={locale} />
        </Suspense>
      </div>
    </div>
  );
}

export function ResultsView({ locale }: { locale: Locale }) {
  const c = resultsCopy[locale];
  return (
    <div data-room="signals" className="room-light">
      <div className="shell pb-28 pt-28 md:pt-36">
        <h1 className="max-w-[14ch]">{c.hero}</h1>
        <p className="lead mt-6 max-w-[48ch]">{c.sub}</p>
        <Results copy={c} board={boardCopy(locale)} locale={locale} pick={locale === "en" ? "One block is one trade. Touch any of them to replay it." : "Ek block, ek trade. Kisi ko bhi chhuo aur dobara dekho."} />
        <section className="mt-24 grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2>{c.method.title}</h2>
            <p className="lead mt-4">{c.method.intro}</p>
          </div>
          <div>
            <ul className="grid gap-4">
              {c.method.rules.map((r) => (
                <li key={r} className="border-l-2 border-room pl-5">
                  {r}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-muted">{c.method.log}</p>
          </div>
        </section>
        <p className="mt-16 max-w-[52ch] text-lg">
          {c.patterns.text}{" "}
          <Link href={href(locale, c.patterns.href)} className="link">
            {c.patterns.button}
          </Link>
        </p>
      </div>
    </div>
  );
}
