import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseField } from "@/components/academy/scenes";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { Sky } from "@/components/patterns/sky";
import "@/components/patterns/patterns.css";
import { PatternViewer } from "@/components/patterns/viewer";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, datasetData, getPage, hubBreadcrumbData, toJsonLd } from "@/lib/seo";
import { getShape, realCase } from "@/lib/ui/cases";
import { getDoc, type PatternDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { patternCards } from "@/lib/ui/pattern-cards";
import { patternCopy } from "@/lib/ui/pattern-copy";
import { patternStars } from "@/lib/ui/pattern-space";
import { splitBody } from "@/lib/ui/sections";
import { getStudy } from "@/lib/ui/study";
import { Crumb, more, Next } from "./library";

export function PatternsView({ locale }: { locale: Locale }) {
  const p = academyCopy[locale].patterns;
  const w = patternCopy[locale];
  const m = more[locale];
  const stars = patternStars(locale);
  const clear = stars.filter((s) => s.verdict === "better-than-chance").length;
  const above = stars.filter((s) => s.worked > s.chance).length;
  return (
    <div data-room="patterns">
      <JsonLd data={hubBreadcrumbData(locale, "patterns")} />
      <Sky
        stars={stars}
        words={{ ...m, ...w, search: p.search, few: p.page.tooFew, casesLabel: p.page.cases, workedLabel: p.page.worked, failedLabel: p.page.failed, average: p.page.average }}
        head={
          <>
            <h1>{p.hero}</h1>
            <p className="lead mt-5 max-w-[36ch]">{w.lineHelp}</p>
          </>
        }
      />
      <div className="shell pb-24 pt-10">
        <section className="tally">
          <p className="display tally-big">{fill(w.noneBig, { n: clear, all: stars.length })}</p>
          <div>
            <p className="lead max-w-[42ch]">{fill(w.noneText, { above, below: stars.length - above })}</p>
            <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-4 inline-flex min-h-11 items-center text-lg">
              {m.survived}
            </Link>
            <p className="mt-3 text-muted">
              {p.page.period} {w.faint} {w.rangeHelp}
            </p>
          </div>
        </section>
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
  const card = patternCards(locale).find((p) => p.slug === slug);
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
  const label = { above: m.bullish, below: m.bearish };
  return (
    <article data-room="patterns">
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page), datasetData(page)].filter((x) => x)) }} />}
      <div className="room-light">
        <div className="shell pb-10 pt-28 md:pt-32">
          <Crumb to={href(locale, "/academy/patterns")}>{m.patterns}</Crumb>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="lesson-title">{card.name}</h1>
            <p className="text-lg text-muted">
              {doc.meta.direction === "bullish" ? label.above : doc.meta.direction === "bearish" ? label.below : m.neutral}
            </p>
          </div>
          <div className="mt-8">
            <PatternViewer
              data={{
                candles,
                focus: [shape.patternCandles[0] - from, shape.patternCandles[1] - from],
                signal: shape.signalCandle - from,
                levels: shape.levels,
                parts: shape.parts.map((x) => ({ at: x.candle - from, label: x.label[locale] })),
                lines: shape.lines.map((l) => ({ from: [l.from[0] - from, l.from[1]], to: [l.to[0] - from, l.to[1]] })),
                alt: `${card.name}. ${p.model}.`,
              }}
              words={{ build: p.build, flat: p.flat, spin: m.spin, model: p.model, works: m.works, fails: m.fails, entry: p.entry, stop: p.stop, target: p.target, hint: m.hint }}
            />
          </div>
        </div>
      </div>
      <div className="shell grid gap-x-16 gap-y-12 py-14 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0">
          <p className="display text-3xl md:text-4xl">{subtitle(doc.meta.title)}</p>
          <Mdx source={intro} className="lead-prose mt-6" />
        </div>
        {study && study.chanceRate !== undefined && (
          <section aria-label={p.record} className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="part-title mb-6">{p.record}</h2>
            <CaseField cases={study.sampleSize} worked={study.successRate} failed={study.failureRate} chance={study.chanceRate} words={{ cases: p.cases.toLowerCase(), worked: p.worked, failed: p.failed, unclear: p.unclear, chance: p.chance }} />
            <p className="num mt-6 flex items-baseline justify-between gap-4 border-t border-rule pt-4">
              {p.average}
              <strong className="display text-2xl">
                {(study.averageMoveAfterCosts ?? 0) > 0 ? "+" : "−"}
                {percent(Math.abs(study.averageMoveAfterCosts ?? 0), 2)}
              </strong>
            </p>
            <p className="mt-2 text-lg font-semibold">{study.sampleSize < 30 ? p.tooFew : m.verdict[study.verdict ?? "no-clear-difference"]}</p>
            <p className="mt-2 text-base text-muted">{p.period}</p>
          </section>
        )}
      </div>
      {(failed || worked) && (
        <section className="bg-[var(--night-2)] py-16 md:py-24">
          <div className={`shell grid gap-x-14 gap-y-14 ${failed && worked ? "lg:grid-cols-[1.35fr_1fr]" : ""}`}>
            {[failed && { c: failed, title: p.realFail, big: true }, worked && { c: worked, title: p.realWork, big: false }].map(
              (x) =>
                x && (
                  <div key={x.title}>
                    <h2 className={x.big ? "" : "part-title"}>{x.title}</h2>
                    <LiveChart {...x.c.chart} replay={academyCopy[locale].lesson.replay} size={x.big ? "h-72 md:h-[26rem]" : "h-64 md:h-80"} className="mt-6" />
                    <p className="num mt-3 flex justify-between gap-4 text-lg">
                      {m.onTrade}
                      <strong className={`whitespace-nowrap ${x.c.moveAfterCosts < 0 ? "text-[var(--down-text)]" : "text-up"}`}>
                        {x.c.moveAfterCosts > 0 ? "+" : ""}
                        {rupees(20_000 * x.c.moveAfterCosts)}
                      </strong>
                    </p>
                  </div>
                ),
            )}
          </div>
        </section>
      )}
      <div className="shell py-16 md:py-24">
        <div className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
          {sections.map((s) => (
            <section key={s.id} className="min-w-0">
              <h2 id={s.id} className="part-title">
                {s.heading}
              </h2>
              <Mdx source={s.md} className="mt-4" />
            </section>
          ))}
        </div>
        <Link href={href(locale, "/paper-trading")} className="btn btn-solid mt-14">
          {m.paper}
        </Link>
        <Next locale={locale} type="patterns" slug={slug} />
        <TrustBox type="patterns" locale={locale} slug={slug} className="mt-14" />
      </div>
    </article>
  );
}
