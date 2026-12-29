import Link from "next/link";
import { Behind, ProCompare, StaySafe } from "@/components/home/closing";
import { Dial } from "@/components/home/dial";
import { LiveSignals } from "@/components/home/live-signals";
import { Ascent } from "@/components/home/lower/ascent";
import { ShapeStory } from "@/components/home/lower/shape-story";
import { BigTitle, Wipe } from "@/components/home/lower/big-title";
import { Loader } from "@/components/home/loader";
import { Magnetic } from "@/components/home/magnetic";
import { Platform } from "@/components/home/platform";
import { Record } from "@/components/home/record";
import { Scramble } from "@/components/home/scramble";
import { Slam } from "@/components/home/slam";
import { StageHost } from "@/components/home/stage-host";
import { Story } from "@/components/home/story";
import { Terminal } from "@/components/home/terminal";
import { TickerBar } from "@/components/home/ticker";
import { Wall } from "@/components/home/wall";
import { MemberCard } from "@/components/pro/member-card";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { homeData, toJsonLd } from "@/lib/seo";
import { boardCopy } from "@/lib/ui/board-copy";
import { proCopy, resultsCopy } from "@/lib/ui/copy";
import { courseCards } from "@/lib/ui/course";
import { homeCopy } from "@/lib/ui/home-copy";
import { homeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { sampleSignals } from "@/lib/ui/mock/signals";
import { patternCards } from "@/lib/ui/pattern-cards";
import { withPlan } from "@/lib/ui/plan-copy";
import { ready, type Feature } from "@/lib/ui/ready";
import "@/styles/big.css";
import "@/styles/home.css";

/** Chosen by the owner on 29 December 2026. */
const HEADLINE = "c";

export function HomeView({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const w = homeWords[locale];
  const board = boardCopy(locale);
  const cards = patternCards(locale);
  const shown = ["bull-flag", "head-and-shoulders", "ascending-triangle", "double-bottom"].flatMap((s) => cards.filter((c) => c.slug === s));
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
              <Slam lines={lines} topic={w.topic} />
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
          <div>
            <Terminal words={w.terminal} copy={hero.terminal} example={copy.common.exampleLabel} note={copy.common.exampleNote} />
            <p className="mt-3 bg-bg/85 px-4 py-2.5 text-base leading-snug">
              {w.plain.map(([term, meaning]) => (
                <span key={term}>
                  <strong className="text-gold">{term}:</strong> {meaning}{" "}
                </span>
              ))}
            </p>
          </div>
        </div>
        <a href="#story" className="scroll-hint story-text mx-auto mt-7 flex min-h-11 flex-col items-center gap-2 font-bold">
          {hero.scrollHint}
          <span aria-hidden className="scroll-wick" />
        </a>
      </section>
      <TickerBar copy={copy.scene3Ticker} locale={locale} />
      <Platform copy={copy.platform} words={w.board} board={board} patterns={shown} pro={{ rows: rows.map((r) => ({ name: r.name, pro: r.pro })), price: withPlan(pro.priceMonthly) }} locale={locale} />
      <Story copy={copy.scene4Story} example={copy.common.exampleLabel} />
      <LiveSignals copy={copy.scene5Signals} words={w.signal} boardWords={w.board2} board={board} locale={locale} first={process.env.NEXT_PUBLIC_API_MODE === "live" ? null : sampleSignals({})} />
      <ShapeStory words={w.shape} flag={cards.find((c) => c.slug === "bull-flag")!} example={copy.common.exampleLabel} locale={locale} />
      <Ascent copy={copy.scene7Academy} words={w.climb} levels={courseCards(locale)} locale={locale} />
      <Wall copy={copy.scene8Patterns} words={w.wall} patterns={cards} locale={locale} />
      <Wipe to="#04080c" />
      <Record copy={copy.scene9Record} words={w.record} board={board} examples={resultsCopy[locale].examples} locale={locale} />
      <Dial copy={copy.scene10Tools} words={w.dial} example={copy.common.exampleLabel} locale={locale} />
      <section data-room="pro" aria-labelledby="pro-title" className="vault-room relative z-10 overflow-clip pt-24 md:pt-32">
        <div className="shell">
          <BigTitle id="pro-title" text={pro.title} className="gold-title mx-auto text-center" />
          <div className="grid items-start gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.5fr]">
            <div className="lg:sticky lg:top-24">
              <div className="card-turn">
                <MemberCard name={proCopy[locale].hero.cardName} member="Member" alt={proCopy[locale].hero.altText} brand={brand.name} />
              </div>
              <p className="lead max-w-[36ch]">{pro.sub}</p>
            </div>
            <div className="lg:pt-10">
              <ProCompare copy={pro} rows={rows} prices={{ monthly: withPlan(pro.priceMonthly), yearly: withPlan(pro.priceYearly) }} saves={withPlan(pro.yearlySaves)} locale={locale} />
            </div>
          </div>
        </div>
      </section>
      <Wipe to="#efe6d6" />
      <Behind copy={{ title: copy.behind.title, facts: copy.behind.facts, button: copy.behind.button }} words={w.behind} tested={cards.map((c) => ({ slug: c.slug, name: c.name, href: c.href, beat: !(c.few || c.worked === null || c.chance === null || c.worked <= c.chance) }))} locale={locale} />
      <StaySafe copy={copy.staySafe} words={w.safe} locale={locale} />
      <section aria-labelledby="faq-title" className="relative z-10 bg-bg pb-24 pt-10 md:pb-36">
        <div className="shell flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <BigTitle id="faq-title" text={faq.title} />
          <Link href={href(locale, faq.button.href)} className="link inline-flex min-h-11 items-center">
            {faq.button.label}
          </Link>
        </div>
        <div className="asks mt-8">
          {faq.items.map((f) => (
            <details key={f.q} name="home-faq" className="ask">
              <summary>
                <span className="shell flex items-center gap-5 md:gap-8">
                  <span aria-hidden className="ask-candle" />
                  <span className="ask-words">{f.q}</span>
                </span>
              </summary>
              <div className="shell">
                <p className="max-w-[58ch] pb-9 pl-9 text-xl md:pl-14 md:text-2xl md:leading-snug">{f.a}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
      <section id="sunrise" aria-labelledby="final-title" className="sunrise relative z-10">
        <div className="shell flex min-h-svh flex-col items-center justify-end pb-20 pt-32 text-center">
          <h2 id="final-title" className="final-title story-text">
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
