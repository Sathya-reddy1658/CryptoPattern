import Link from "next/link";
import { LiveSignals } from "@/components/home/live-signals";
import { Loader } from "@/components/home/loader";
import { Magnetic } from "@/components/home/magnetic";
import { Scramble } from "@/components/home/scramble";
import { Slam } from "@/components/home/slam";
import { StageHost } from "@/components/home/stage-host";
import { Story } from "@/components/home/story";
import { Terminal } from "@/components/home/terminal";
import { TickerBar } from "@/components/home/ticker";
import type { Locale } from "@/lib/contracts";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { sampleSignals } from "@/lib/ui/mock/signals";

/** Chosen by the owner on 29 December 2026. */
const HEADLINE = "c";

export function HomeView({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const hero = copy.scene2Hero;
  const lines = hero.headlineOptions.find((o) => o.id === HEADLINE)?.lines ?? hero.headlineOptions[0].lines;
  return (
    <StageHost>
      <Loader status={copy.scene1Loader.status} skip={copy.scene1Loader.skip} />
      <section className="relative z-10 flex min-h-svh flex-col justify-center pb-6 pt-20">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_44rem_at_8%_45%,rgb(5_6_10/0.92),rgb(5_6_10/0.6)_45%,transparent_78%)]" />
        <div className="shell grid items-center gap-10 lg:grid-cols-[1.12fr_1fr]">
          <div>
            <Scramble text={hero.eyebrow} className="story-text w-fit bg-bg/70 px-2 py-0.5 -ml-2" />
            <div className="hero-title mt-4">
              <Slam lines={lines} />
            </div>
            <p className="rise story-text mt-6 max-w-[42ch] text-lg md:text-xl">
              <span className="sm:hidden">{hero.subShort}</span>
              <span className="max-sm:hidden">{hero.sub}</span>
            </p>
            <div className="rise mt-7 flex flex-wrap gap-4" style={{ "--delay": "1.2s" } as React.CSSProperties}>
              <Magnetic className="max-sm:w-full">
                <Link href={href(locale, "/signals")} className="btn btn-solid w-full">
                  {hero.primaryButton}
                </Link>
              </Magnetic>
              <Magnetic className="max-sm:w-full">
                <Link href={href(locale, "/academy")} className="btn btn-line w-full">
                  {hero.secondaryButton}
                </Link>
              </Magnetic>
            </div>
          </div>
          <Terminal copy={hero.terminal} example={copy.common.exampleLabel} note={copy.common.exampleNote} />
        </div>
        <a href="#story" className="scroll-hint story-text mx-auto mt-7 flex min-h-11 flex-col items-center gap-2 font-bold">
          {hero.scrollHint}
          <span aria-hidden className="scroll-wick" />
        </a>
      </section>
      <TickerBar copy={copy.scene3Ticker} />
      <Story copy={copy.scene4Story} example={copy.common.exampleLabel} />
      <LiveSignals copy={copy.scene5Signals} common={copy.common} locale={locale} first={process.env.NEXT_PUBLIC_API_MODE === "live" ? null : sampleSignals({})} />
    </StageHost>
  );
}
