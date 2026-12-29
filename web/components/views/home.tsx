import Link from "next/link";
import { Climb } from "@/components/academy/climb";
import { Behind, ProCompare, StaySafe } from "@/components/home/closing";
import { Dial } from "@/components/home/dial";
import { LiveSignals } from "@/components/home/live-signals";
import { Loader } from "@/components/home/loader";
import { Magnetic } from "@/components/home/magnetic";
import { Platform } from "@/components/home/platform";
import { Record } from "@/components/home/record";
import { Scramble } from "@/components/home/scramble";
import { Slam } from "@/components/home/slam";
import { StageHost } from "@/components/home/stage-host";
import { Steps } from "@/components/home/steps";
import { Story } from "@/components/home/story";
import { Terminal } from "@/components/home/terminal";
import { TickerBar } from "@/components/home/ticker";
import { Wall } from "@/components/home/wall";
import { MemberCard } from "@/components/pro/member-card";
import { climbWords } from "@/components/academy/words";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { homeData, toJsonLd } from "@/lib/seo";
import { boardCopy } from "@/lib/ui/board-copy";
import { proCopy, resultsCopy } from "@/lib/ui/copy";
import { courseCards } from "@/lib/ui/course";
import { exampleSignal } from "@/lib/ui/example-signal";
import { homeCopy } from "@/lib/ui/home-copy";
import { homeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { sampleSignals } from "@/lib/ui/mock/signals";
import { patternCards } from "@/lib/ui/pattern-cards";
import { withPlan } from "@/lib/ui/plan-copy";
import { ready, type Feature } from "@/lib/ui/ready";

/** Chosen by the owner on 29 December 2026. */
const HEADLINE = "c";

export function HomeView({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const w = homeWords[locale];
  const board = boardCopy(locale);
  const cards = patternCards(locale);
  const shown = ["bull-flag", "head-and-shoulders", "ascending-triangle", "double-bottom"].flatMap((s) => cards.filter((c) => c.slug === s));
  const below = cards.filter((c) => c.few || c.worked === null || c.chance === null || c.worked <= c.chance).length;
  const pro = copy.scene11Pro;
  const rows = [...pro.compare.rows, ...pro.compare.whenReady.filter((r) => ready.has(r.feature as Feature))].map((r) => ({ name: r.name, free: withPlan(r.free), pro: withPlan(r.pro) }));
  const { faq, final } = copy.scene12Final;
  const inside = [
    ["/signals", w.insideItems.signals],
    ["/academy", w.insideItems.lessons],
    ["/academy/patterns", w.insideItems.patterns],
    ["/paper-trading", w.insideItems.paper],
  ];
  const hero = copy.scene2Hero;
  const lines = hero.headlineOptions.find((o) => o.id === HEADLINE)?.lines ?? hero.headlineOptions[0].lines;
  return (
    <StageHost>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(homeData(locale)) }} />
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
            <ul aria-label={w.inside} className="rise story-text mt-5 flex flex-wrap gap-x-6" style={{ "--delay": "1.35s" } as React.CSSProperties}>
              {inside.map(([to, label]) => (
                <li key={to}>
                  <Link href={href(locale, to)} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-gold">
                    <span aria-hidden className="h-3.5 w-1.5 bg-gold" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Terminal words={w.terminal} copy={hero.terminal} example={copy.common.exampleLabel} note={copy.common.exampleNote} />
        </div>
        <a href="#story" className="scroll-hint story-text mx-auto mt-7 flex min-h-11 flex-col items-center gap-2 font-bold">
          {hero.scrollHint}
          <span aria-hidden className="scroll-wick" />
        </a>
      </section>
      <TickerBar copy={copy.scene3Ticker} locale={locale} />
      <Platform copy={copy.platform} words={w.board} board={board} patterns={shown} pro={{ rows: rows.map((r) => ({ name: r.name, pro: r.pro })), price: withPlan(pro.priceMonthly) }} locale={locale} />
      <Story copy={copy.scene4Story} example={copy.common.exampleLabel} />
      <LiveSignals copy={copy.scene5Signals} board={board} locale={locale} first={process.env.NEXT_PUBLIC_API_MODE === "live" ? null : sampleSignals({})} />
      <Steps copy={copy.scene6Steps} words={w.steps} flag={cards.find((c) => c.slug === "bull-flag")!} signal={exampleSignal("")} board={board} locale={locale} />
      <section data-room="academy" aria-labelledby="climb-title" className="room-light relative z-10 py-20 md:py-28">
        <div className="shell">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
            <div>
              <h2 id="climb-title">{copy.scene7Academy.title}</h2>
              <p className="lead mt-4 max-w-[46ch]">{copy.scene7Academy.sub}</p>
            </div>
            <Link href={href(locale, copy.scene7Academy.button.href)} className="btn btn-solid">
              {copy.scene7Academy.button.label}
            </Link>
          </div>
          <Climb levels={courseCards(locale)} words={climbWords(locale)} compact />
          <Link href={href(locale, copy.scene7Academy.allButton.href)} className="link mt-6 inline-flex min-h-11 items-center">
            {copy.scene7Academy.allButton.label}
          </Link>
        </div>
      </section>
      <Wall copy={copy.scene8Patterns} words={w.wall} patterns={cards} locale={locale} />
      <Record copy={copy.scene9Record} words={w.record} board={board} examples={resultsCopy[locale].examples} locale={locale} />
      <Dial copy={copy.scene10Tools} words={w.dial} example={copy.common.exampleLabel} locale={locale} />
      <section data-room="pro" aria-labelledby="pro-title" className="room-light relative z-10 bg-[linear-gradient(#0d0a05,var(--night))] py-20 md:py-28">
        <div className="shell grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr] lg:items-center">
          <div>
            <h2 id="pro-title">{pro.title}</h2>
            <p className="lead mt-4 max-w-[40ch]">{pro.sub}</p>
            <MemberCard name={proCopy[locale].hero.cardName} member="Member" alt={proCopy[locale].hero.altText} brand={brand.name} />
          </div>
          <ProCompare copy={pro} rows={rows} prices={{ monthly: withPlan(pro.priceMonthly), yearly: withPlan(pro.priceYearly) }} saves={withPlan(pro.yearlySaves)} locale={locale} />
        </div>
      </section>
      <Behind copy={{ title: copy.behind.title, facts: copy.behind.facts, button: copy.behind.button }} words={w.behind} below={below} locale={locale} />
      <StaySafe copy={copy.staySafe} words={w.safe} locale={locale} />
      <section aria-labelledby="faq-title" className="relative z-10 bg-bg pb-20 md:pb-28">
        <div className="shell grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.8fr]">
          <div>
            <h2 id="faq-title">{faq.title}</h2>
            <Link href={href(locale, faq.button.href)} className="link mt-5 inline-flex min-h-11 items-center">
              {faq.button.label}
            </Link>
          </div>
          <div className="border-t border-rule">
            {faq.items.map((f) => (
              <details key={f.q} name="home-faq" className="border-b border-rule">
                <summary className="flex min-h-16 items-center py-4 text-xl font-semibold">{f.q}</summary>
                <p className="max-w-[60ch] pb-6 text-lg">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section id="sunrise" aria-labelledby="final-title" className="sunrise relative z-10">
        <div className="shell flex min-h-[86svh] flex-col items-center justify-end pb-20 pt-32 text-center">
          <h2 id="final-title" className="story-text max-w-[14ch] !text-[clamp(2.8rem,1.6rem+5vw,6.4rem)]">
            {final.title}
          </h2>
          <p className="lead story-text mt-4">{final.sub}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Magnetic>
              <Link href={href(locale, final.primary.href)} className="btn btn-solid">
                {final.primary.label}
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href={href(locale, final.secondary.href)} className="btn btn-line bg-bg/70">
                {final.secondary.label}
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>
    </StageHost>
  );
}
