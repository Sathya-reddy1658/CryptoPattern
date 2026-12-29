import Link from "next/link";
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
