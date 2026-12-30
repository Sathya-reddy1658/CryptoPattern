import { Title } from "@/components/ui/lit";
import Link from "next/link";
import "@/components/scenes/poster.css";
import "@/components/results/results.css";
import { Counting } from "@/components/results/counting";
import { Results } from "@/components/results/results";
import { BoardRoom } from "@/components/signals/scene/board-room";
import { guestBoard, guestSignal } from "@/components/signals/scene/guest";
import { SignalStory } from "@/components/signals/scene/story";
import type { Locale } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { resultsCopy, signalsCopy } from "@/lib/ui/copy";
import { href } from "@/lib/ui/i18n";
import { patternCards } from "@/lib/ui/pattern-cards";
import { sceneWords } from "@/lib/ui/scene-words";

/** No Suspense around the board: a large streamed part stays hidden until JavaScript runs, and the board is public. */
export async function SignalsView({ locale }: { locale: Locale }) {
  return (
    <div data-room="signals" className="sg-page overflow-x-clip">
      <BoardRoom copy={boardCopy(locale)} scene={sceneWords[locale]} locale={locale} first={await guestBoard()} />
    </div>
  );
}

export async function SignalView({ locale, id }: { locale: Locale; id: string }) {
  return (
    <div data-room="signals" className="sg-page">
      <SignalStory id={id} first={await guestSignal(id)} copy={{ board: boardCopy(locale), scene: sceneWords[locale] }} detail={signalsCopy[locale].detail} patterns={Object.fromEntries(patternCards(locale).map((p) => [p.slug, p.name]))} locale={locale} />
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
            <h2 className="big"><Title>{c.method.title}</Title></h2>
            <p className="lead mt-4">{c.method.intro}</p>
          </Counting>
        }
      >
        <h1 className="big"><Title>{c.hero}</Title></h1>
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
