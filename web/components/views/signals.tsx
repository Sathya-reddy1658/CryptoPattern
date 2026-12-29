import Link from "next/link";
import { Suspense } from "react";
import "@/components/scenes/poster.css";
import "@/components/results/results.css";
import { Counting } from "@/components/results/counting";
import { Results } from "@/components/results/results";
import { Board } from "@/components/signals/board";
import { SignalDetail } from "@/components/signals/detail";
import type { Locale } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { resultsCopy, signalsCopy } from "@/lib/ui/copy";
import { href } from "@/lib/ui/i18n";
import { patternCards } from "@/lib/ui/pattern-cards";
import { signalWords } from "@/lib/ui/signals";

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

const key = {
  en: { sub: "How our signals ended, win or lose, after fees. A signal is our plan for one trade: when to buy a coin and when to sell.", one: "One bar is one trade. DOGE and BNB are coins.", up: "Above the line: it made money.", down: "Under the line: it lost money." },
  hinglish: { sub: "Yahan dikhta hai ki hamare signal kaise khatam hue, fees kaat ke. Signal matlab ek trade ka plan: coin kab kharidna hai, kab bechna hai.", one: "Ek patti, ek trade. DOGE aur BNB coin hain.", up: "Line ke upar: paisa bana.", down: "Line ke neeche: paisa gaya." },
};
/** What the picture shows, readable before anything moves. */
function Key({ locale }: { locale: Locale }) {
  const k = key[locale];
  return (
    <div className="sea-key">
      <p>{k.one}</p>
      <p>
        <i aria-hidden /> {k.up}
      </p>
      <p>
        <i aria-hidden data-down /> {k.down}
      </p>
    </div>
  );
}

export function ResultsView({ locale }: { locale: Locale }) {
  const c = resultsCopy[locale];
  return (
    <div data-room="signals" className="results-page">
      <Results
        copy={c}
        board={boardCopy(locale)}
        locale={locale}
        after={
          <Counting rules={c.method.rules} locale={locale}>
            <h2 className="big">{c.method.title}</h2>
            <p className="lead mt-4">{c.method.intro}</p>
          </Counting>
        }
      >
        <h1 className="big">{c.hero}</h1>
        <p className="lead mt-5 max-w-[42ch]">{key[locale].sub}</p>
        <Key locale={locale} />
      </Results>
      <div className="shell grid gap-x-16 gap-y-8 pb-28 pt-4 lg:grid-cols-2">
        <p className="border-l-4 border-room pl-5">{c.method.log}</p>
        <p className="text-lg">
          {c.patterns.text}{" "}
          <Link href={href(locale, c.patterns.href)} className="link">
            {c.patterns.button}
          </Link>
        </p>
      </div>
    </div>
  );
}
