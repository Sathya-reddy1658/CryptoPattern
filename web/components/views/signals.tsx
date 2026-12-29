import Link from "next/link";
import { Suspense } from "react";
import { Results } from "@/components/results/results";
import { ControlRoom } from "@/components/signals/tower/control-room";
import { guestBoard, guestSignal } from "@/components/signals/tower/guest";
import { SignalRide } from "@/components/signals/tower/ride";
import type { Locale } from "@/lib/contracts";
import { boardCopy } from "@/lib/ui/board-copy";
import { resultsCopy, signalsCopy } from "@/lib/ui/copy";
import { href } from "@/lib/ui/i18n";
import { liftWords } from "@/lib/ui/lift-words";
import { patternCards } from "@/lib/ui/pattern-cards";
import { signalWords } from "@/lib/ui/signals";

export function SignalsView({ locale }: { locale: Locale }) {
  const { list } = signalsCopy[locale];
  const lift = liftWords[locale];
  return (
    <div data-room="signals" className="room-light">
      <div className="shell pb-28 pt-22 md:pt-24">
        <div className="grid gap-x-14 gap-y-3 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h1 className="max-w-[18ch] !text-[clamp(2.1rem,1.4rem+2.3vw,3.5rem)]">{list.hero}</h1>
          <div>
            <p className="max-w-[58ch] max-md:hidden">{lift.how}</p>
            <Link href={href(locale, list.first.href)} className="link inline-flex min-h-11 items-center">
              {list.first.button}
            </Link>
          </div>
        </div>
        <Suspense fallback={<p className="lead mt-8 min-h-[60svh]">{signalWords[locale].loading}</p>}>
          <GuestRoom locale={locale} />
        </Suspense>
      </div>
    </div>
  );
}

async function GuestRoom({ locale }: { locale: Locale }) {
  return <ControlRoom copy={boardCopy(locale)} lift={liftWords[locale]} locale={locale} first={await guestBoard()} />;
}

export async function SignalView({ locale, id }: { locale: Locale; id: string }) {
  const copy = { board: boardCopy(locale), lift: liftWords[locale] };
  return (
    <div data-room="signals" className="room-light">
      <div className="shell min-h-[80svh] pb-28 pt-20 md:pt-24">
        <SignalRide id={id} first={await guestSignal(id)} copy={copy} detail={signalsCopy[locale].detail} patterns={Object.fromEntries(patternCards(locale).map((p) => [p.slug, p.name]))} locale={locale} />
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
