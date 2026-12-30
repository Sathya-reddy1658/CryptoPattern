import Link from "next/link";
import { Behind, ProCompare, StaySafe } from "@/components/home/closing";
import { LiveSignals } from "@/components/home/live-signals";
import { Ascent } from "@/components/home/lower/ascent";
import { BigTitle, Wipe } from "@/components/home/lower/big-title";
import { Magnetic } from "@/components/home/magnetic";
import type { Perk, PerkId } from "@/components/home/pro-room";
import { Platform } from "@/components/home/platform";
import { StageHost } from "@/components/home/stage-host";
import { Story } from "@/components/home/story";
import { TickerBar } from "@/components/home/ticker";
import { topFonts } from "@/components/home/top/fonts";
import { Hero } from "@/components/home/top/hero";
import { Wall } from "@/components/home/wall";
import { MemberCard } from "@/components/pro/member-card";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import { homeData, toJsonLd } from "@/lib/seo";
import { boardCopy } from "@/lib/ui/board-copy";
import { proCopy } from "@/lib/ui/copy";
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
import "@/styles/home-top.css";

/** The rows of the comparison in home.json, in their order there. */
const BASE_PERKS: PerkId[] = ["signals", "course", "journal", "alerts"];

export function HomeView({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const w = homeWords[locale];
  const board = boardCopy(locale);
  const cards = patternCards(locale);
  const shown = ["bull-flag", "head-and-shoulders", "ascending-triangle", "double-bottom"].flatMap((s) => cards.filter((c) => c.slug === s));
  const pro = copy.scene11Pro;
  const inWords = (r: { name: string; free: string; pro: string }) => ({ name: r.name, free: withPlan(r.free), pro: withPlan(r.pro) });
  const perks: Perk[] = [
    ...pro.compare.rows.map((r, i) => ({ id: BASE_PERKS[i], ...inWords(r) })),
    ...pro.compare.whenReady.filter((r) => ready.has(r.feature as Feature)).map((r) => ({ id: r.feature as PerkId, ...inWords(r) })),
  ];
  const rows = perks.map(inWords);
  const { faq, final } = copy.scene12Final;
  return (
    <StageHost className={topFonts}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(homeData(locale)) }} />
      <Hero topic={w.topic} words={w.top} locale={locale} />
      <div className="tape">
        <TickerBar copy={copy.scene3Ticker} locale={locale} />
      </div>
      <Platform copy={copy.platform} words={w.board} board={board} patterns={shown} pro={{ perks, labels: { free: pro.compare.free, pro: pro.compare.pro }, price: withPlan(pro.priceMonthly) }} locale={locale} />
      <Story copy={copy.scene4Story} lines={w.story.beats} note={w.story.note} />
      <LiveSignals copy={copy.scene5Signals} words={w.board2} board={board} locale={locale} first={process.env.NEXT_PUBLIC_API_MODE === "live" ? null : sampleSignals({})} />
      <Ascent copy={copy.scene7Academy} words={w.climb} levels={courseCards(locale)} locale={locale} />
      <Wall copy={copy.scene8Patterns} words={w.wall} patterns={cards} locale={locale} />
      <Wipe to="#0a0508" />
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
