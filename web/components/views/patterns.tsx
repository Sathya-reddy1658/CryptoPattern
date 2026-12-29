import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Door, Related } from "@/components/academy/door";
import { libraryWords, more } from "@/components/academy/library-words";
import { CaseField } from "@/components/academy/scenes";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { Hall } from "@/components/patterns/hall";
import { Library } from "@/components/patterns/library";
import { PatternStage } from "@/components/patterns/stage";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, datasetData, getPage, hubBreadcrumbData, relatedLinks, toJsonLd } from "@/lib/seo";
import { getShape, realCase } from "@/lib/ui/cases";
import { getDoc, type PatternDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { homeCopy } from "@/lib/ui/home-copy";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { glyphFor } from "@/lib/ui/openings";
import { patternCards } from "@/lib/ui/pattern-cards";
import { galleryCards } from "@/lib/ui/pattern-solids";
import { splitBody } from "@/lib/ui/sections";
import type { Sky } from "@/lib/ui/sky";
import { getStudy } from "@/lib/ui/study";
import "@/components/academy/academy.css";
import "@/components/patterns/patterns.css";

/** The dark hall where the shapes stand. */
const HALL: Sky = { room: "#7b5cff", room2: "#c3b3ff", top: "#05050c", mid: "#0f0b2a", low: "#3a24a0" };
const hallVars = { "--sky-top": HALL.top, "--sky-mid": HALL.mid, "--sky-low": HALL.low } as CSSProperties;
/** The ones that stand in the entrance: well known, and different from each other. */
const ENTRANCE = ["head-and-shoulders", "morning-star", "bull-flag", "double-bottom", "rising-wedge", "three-white-soldiers", "cup-and-handle", "symmetrical-triangle", "bearish-engulfing"];

export function PatternsView({ locale }: { locale: Locale }) {
  const p = academyCopy[locale].patterns;
  const m = more[locale];
  const cards = galleryCards(locale);
  const exhibits = ENTRANCE.flatMap((slug) => cards.filter((c) => c.slug === slug)).map(({ name, href, solid, worked, chance, few }) => ({ name, href, solid, worked: few ? null : worked, chance }));
  return (
    <div data-room="patterns" className="academy" style={hallVars}>
      <JsonLd data={hubBreadcrumbData(locale, "patterns")} />
      <Hall exhibits={exhibits} words={{ worked: p.page.worked, chance: p.page.chance, before: m.before, after: m.after }}>
        <h1>{p.hero}</h1>
        <p className="lead mt-5 max-w-[34ch]">{p.sub}</p>
        <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-3 inline-flex min-h-11 items-center">
          {m.survived}
        </Link>
      </Hall>
      <div className="shell gallery-room">
        <Library patterns={cards} words={libraryWords(locale)} />
        <p className="mt-14 text-muted">
          {p.page.model}. {p.page.period}
        </p>
      </div>
    </div>
  );
}

/** "Bull flag: how the number gets made" under a "Bull flag" headline only needs the second half. */
const subtitle = (title: string) => {
  const rest = title.split(/:\s+/).slice(1).join(": ") || title;
  return rest[0].toUpperCase() + rest.slice(1);
};

export function PatternView({ slug, locale }: { slug: string; locale: Locale }) {
  const doc = getDoc("patterns", locale, slug) as PatternDoc | null;
  const shape = getShape(slug);
  const cards = patternCards(locale);
  const at = cards.findIndex((p) => p.slug === slug);
  const card = cards[at];
  if (!doc || !shape || !card) notFound();
  const p = academyCopy[locale].patterns.page;
  const m = more[locale];
  const study = getStudy(doc.meta.studyId);
  const failed = realCase(slug, "failed", locale);
  const worked = realCase(slug, "worked", locale);
  const page = getPage(locale, "patterns", slug);
  const { intro, sections } = splitBody(doc.body);
  // Only the pattern and a little road before and after it, so it fills the stage.
  const from = Math.max(0, shape.patternCandles[0] - 7);
  const candles = shape.candles.slice(from, shape.signalCandle + 9);
  const next = cards[(at + 1) % cards.length];
  const real = [failed && { c: failed, title: p.realFail, bad: true }, worked && { c: worked, title: p.realWork, bad: false }].filter((x) => x !== null);
  return (
    <article data-room="patterns" className="academy lesson" style={hallVars}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page), datasetData(page)].filter((x) => x)) }} />}
      <div aria-hidden className="read-line" />
      <PatternStage
        sky={HALL}
        data={{
          candles,
          signal: shape.signalCandle - from,
          levels: shape.levels,
          parts: shape.parts.map((x) => ({ at: x.candle - from, label: x.label[locale] })),
          lines: shape.lines.map((l) => ({ from: [l.from[0] - from, l.from[1]], to: [l.to[0] - from, l.to[1]] })),
          alt: `${card.name}. ${p.model}.`,
          still: { up: card.up, down: card.down, lines: card.lines },
        }}
        words={{ build: p.build, flat: p.flat, model: p.model, works: m.works, fails: m.fails, entry: p.entry, stop: p.stop, target: p.target, hint: m.hint }}
      >
        <Link href={href(locale, "/academy/patterns")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
          {m.patterns}
        </Link>
        <h1 className="lesson-title">{card.name}</h1>
        <p className="film-promise">{doc.meta.direction === "bullish" ? m.bullish : doc.meta.direction === "bearish" ? m.bearish : m.neutral}</p>
      </PatternStage>

      <div className="shell pattern-lead">
        <p className="display">{subtitle(doc.meta.title)}</p>
        <Mdx source={intro} designed className="lead-prose" />
      </div>

      {study && study.chanceRate !== undefined && (
        <section aria-label={p.record} className="record">
          <div className="shell">
            <div className="record-head">
              <h2 className="part-title">{p.record}</h2>
              <p className="record-verdict display">{study.sampleSize < 30 ? p.tooFew : m.verdict[study.verdict ?? "no-clear-difference"]}</p>
            </div>
            <CaseField cases={study.sampleSize} worked={study.successRate} failed={study.failureRate} chance={study.chanceRate} words={{ cases: p.cases.toLowerCase(), worked: p.worked, failed: p.failed, unclear: p.unclear, chance: p.chance }} />
            <p className="record-average num">
              <span>{p.average}</span>
              <strong className="display">
                {(study.averageMoveAfterCosts ?? 0) > 0 ? "+" : "−"}
                {percent(Math.abs(study.averageMoveAfterCosts ?? 0), 2)}
              </strong>
            </p>
            <p className="mt-3 text-muted">{p.period}</p>
          </div>
        </section>
      )}

      {real.map((x) => (
        <section key={x.title} className="real" data-bad={x.bad}>
          <div className="shell">
            <h2 className="part-title">{x.title}</h2>
            <LiveChart {...x.c.chart} replay={academyCopy[locale].lesson.replay} size="h-72 md:h-[min(30rem,60svh)]" className="mt-8" />
            <p className="real-sum num">
              <span>{m.onTrade}</span>
              <strong className={`font-extrabold ${x.c.moveAfterCosts < 0 ? "text-[var(--down-text)]" : "text-up"}`}>
                {x.c.moveAfterCosts > 0 ? "+" : ""}
                {rupees(20_000 * x.c.moveAfterCosts)}
              </strong>
            </p>
          </div>
        </section>
      ))}

      <div className="shell spread">
        {sections.map((s) => (
          <section key={s.id} className="part">
            <h2 id={s.id} className="part-title">
              {s.heading}
            </h2>
            <Mdx source={s.md} designed />
          </section>
        ))}
        <Link href={href(locale, "/paper-trading")} className="btn btn-solid mt-16">
          {m.paper}
        </Link>
      </div>
      <Door eyebrow={m.next} title={next.name} to={next.href} art={glyphFor(next.href, locale)}>
        <p className="next-tease">{subtitle(getDoc("patterns", locale, next.slug)?.meta.title ?? next.name)}</p>
      </Door>
      <div className="shell py-16 md:py-20">
        <Related label={m.related} links={page ? relatedLinks(page) : []} locale={locale} />
        <p className="mt-10 text-muted">{homeCopy[locale].common.educationLine}</p>
        <TrustBox type="patterns" locale={locale} slug={slug} className="mt-6" />
      </div>
    </article>
  );
}
