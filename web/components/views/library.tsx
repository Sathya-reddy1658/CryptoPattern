import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseField, SceneView } from "@/components/academy/scenes";
import { WordList } from "@/components/academy/word-list";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { Library, type LibraryWords } from "@/components/patterns/library";
import { StudyBoard } from "@/components/patterns/study-board";
import { PatternViewer } from "@/components/patterns/viewer";
import type { Locale } from "@/lib/contracts";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { articleData, breadcrumbData, datasetData, getPage, hubBreadcrumbData, relatedLinks, toJsonLd } from "@/lib/seo";
import type { PageType } from "@/lib/seo/site";
import { getShape, realCase } from "@/lib/ui/cases";
import { getDoc, listDocs, type PatternDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { homeCopy } from "@/lib/ui/home-copy";
import { href, percent, rupees, shortDate } from "@/lib/ui/i18n";
import { patternCards } from "@/lib/ui/pattern-cards";
import { splitBody } from "@/lib/ui/sections";
import { getStudy } from "@/lib/ui/study";
import { wordScene } from "@/lib/ui/word-scenes";

const more = {
  en: {
    patterns: "Patterns",
    all: "All",
    bullish: "Points up",
    bearish: "Points down",
    neutral: "Either way",
    candlestick: "Candles",
    chart: "Shapes",
    above: "Beat chance",
    below: "Did not beat chance",
    compare: "Compare",
    pickOne: "Now pick a second pattern.",
    clear: "Clear",
    none: "Nothing matches. Try fewer filters.",
    direction: "Direction",
    kind: "Type",
    result: "Test result",
    survived: "We tested 45 patterns. Here's what survived.",
    works: "It works",
    fails: "It fails",
    spin: "Spin",
    hint: "Drag it to turn it.",
    verdict: { "too-few": "Too few cases to judge.", "no-clear-difference": "No clear difference from random entries.", "worse-than-chance": "Clearly worse than random entries.", "better-than-chance": "Clearly better than random entries." },
    onTrade: "A ₹20,000 trade after costs",
    paper: "Practise this setup",
    related: "Read next",
    updated: "Updated",
    sort: "Sort by",
    noWord: "No word matches. Try a shorter one.",
    glossary: "Glossary",
    guides: "Guides",
    tableTitle: "The test",
  },
  hinglish: {
    patterns: "Patterns",
    all: "Sab",
    bullish: "Upar",
    bearish: "Neeche",
    neutral: "Dono taraf",
    candlestick: "Candles",
    chart: "Shapes",
    above: "Tukke se behtar",
    below: "Tukke se behtar nahi",
    compare: "Compare karo",
    pickOne: "Ab doosra pattern chuno.",
    clear: "Hatao",
    none: "Kuch nahi mila. Filter kam karo.",
    direction: "Direction",
    kind: "Type",
    result: "Test ka result",
    survived: "Humne 45 pattern test kiye. Dekho kaun bacha.",
    works: "Chalta hai",
    fails: "Fail hota hai",
    spin: "Ghumao",
    hint: "Kheencho aur ghumao.",
    verdict: { "too-few": "Faisle ke liye case bahut kam.", "no-clear-difference": "Tukke se koi saaf fark nahi.", "worse-than-chance": "Tukke se saaf kharab.", "better-than-chance": "Tukke se saaf behtar." },
    onTrade: "₹20,000 ka trade, kharche ke baad",
    paper: "Is setup ki practice karo",
    related: "Aage padho",
    updated: "Update",
    sort: "Kis hisaab se",
    noWord: "Koi shabd nahi mila. Chhota likho.",
    glossary: "Shabdon ka matlab",
    guides: "Guides",
    tableTitle: "Test",
  },
} as const;

export function libraryWords(locale: Locale): LibraryWords {
  const p = academyCopy[locale].patterns;
  const m = more[locale];
  return { ...m, search: p.search, few: p.page.tooFew, cases: p.page.cases, worked: p.page.worked, failed: p.page.failed, chance: p.page.chance, average: p.page.average };
}

export function PatternsView({ locale }: { locale: Locale }) {
  const p = academyCopy[locale].patterns;
  return (
    <div data-room="patterns">
      <JsonLd data={hubBreadcrumbData(locale, "patterns")} />
      <div className="room-light">
        <div className="shell pb-24 pt-28 md:pt-36">
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <h1>{p.hero}</h1>
            <div>
              <p className="lead max-w-[38ch]">{p.sub}</p>
              <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-4 inline-flex min-h-11 items-center">
                {more[locale].survived}
              </Link>
            </div>
          </div>
          <div className="mt-12">
            <Library patterns={patternCards(locale)} words={libraryWords(locale)} />
          </div>
          <p className="mt-10 text-muted">{p.page.period}</p>
        </div>
      </div>
    </div>
  );
}

/** "Bull flag: how the number gets made" under a "Bull flag" headline only needs the second half. */
const subtitle = (title: string) => {
  const rest = title.split(/:\s+/).slice(1).join(": ") || title;
  return rest[0].toUpperCase() + rest.slice(1);
};

function Crumb({ to, children }: { to: string; children: string }) {
  return (
    <Link href={to} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
      {children}
    </Link>
  );
}

function Next({ locale, type, slug }: { locale: Locale; type: PageType; slug: string }) {
  const page = getPage(locale, type, slug);
  const links = page ? relatedLinks(page) : [];
  return (
    <>
      {links.length > 0 && (
        <nav aria-label={more[locale].related} className="mt-20 border-t-2 border-room pt-5">
          <p className="text-lg font-semibold">{more[locale].related}</p>
          <ul className="grid gap-x-12 md:grid-cols-2">
            {links.map((l) => (
              <li key={l.href} className="border-b border-rule">
                <Link href={l.href} className="flex min-h-14 items-center py-2 font-semibold hover:text-room-2">
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="mt-8 text-muted">{homeCopy[locale].common.educationLine}</p>
    </>
  );
}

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

export function GlossaryView({ locale }: { locale: Locale }) {
  const g = academyCopy[locale].glossary;
  const words = listDocs("glossary", locale);
  const groups = Object.entries(g.groups).map(([id, name]) => ({
    id,
    name,
    words: words
      .filter((w) => w.meta.group === id)
      .map((w) => ({ slug: w.meta.slug, word: wordName(w.meta.title), meaning: w.meta.description, href: href(locale, `/academy/glossary/${w.meta.slug}`) }))
      .sort((a, b) => a.word.localeCompare(b.word)),
  }));
  return (
    <div data-room="academy" className="room-light">
      <JsonLd data={hubBreadcrumbData(locale, "glossary")} />
      <div className="shell pb-28 pt-28 md:pt-36">
        <h1 className="max-w-[14ch]">{g.hero}</h1>
        <p className="lead mt-6 max-w-[44ch]">{g.sub}</p>
        <div className="mt-10">
          <WordList groups={groups} search={g.search} none={more[locale].noWord} />
        </div>
      </div>
    </div>
  );
}
const wordName = (title: string) => title.split(/[:?]/)[0].replace(/ (explained|ka matlab|kya hai|kya hota hai)$/i, "");

export function WordView({ slug, locale }: { slug: string; locale: Locale }) {
  const doc = getDoc("glossary", locale, slug);
  if (!doc) notFound();
  const page = getPage(locale, "glossary", slug);
  const scene = wordScene(slug, locale);
  const { intro, sections } = splitBody(doc.body);
  return (
    <article data-room="academy" className="room-light">
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <div className="shell pb-24 pt-28 md:pt-36">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
          <div className="min-w-0">
            <Crumb to={href(locale, "/academy/glossary")}>{more[locale].glossary}</Crumb>
            <h1 className="lesson-title mt-1">{doc.meta.title}</h1>
            <Mdx source={intro} className="lead-prose mt-7" />
          </div>
          {scene && (
            <div className="min-w-0 lg:sticky lg:top-28 lg:self-start lg:pt-14">
              <SceneView scene={scene} replay={academyCopy[locale].lesson.replay} />
            </div>
          )}
        </div>
        <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          {sections.map((s) => (
            <section key={s.id} className="min-w-0">
              <h2 id={s.id} className="part-title">
                {s.heading}
              </h2>
              <Mdx source={s.md} className="mt-4" />
            </section>
          ))}
        </div>
        <Next locale={locale} type="glossary" slug={slug} />
        <TrustBox type="glossary" locale={locale} slug={slug} className="mt-14" />
      </div>
    </article>
  );
}

export function GuidesView({ locale }: { locale: Locale }) {
  const g = academyCopy[locale].guides;
  const guides = listDocs("guides", locale);
  const lead = guides.find((d) => d.meta.slug === "we-tested-45-patterns");
  const cards = patternCards(locale);
  return (
    <div data-room="academy">
      <JsonLd data={hubBreadcrumbData(locale, "guides")} />
      <div className="room-light">
        <div className="shell pb-16 pt-28 md:pt-36">
          <h1 className="max-w-[15ch]">{g.hero}</h1>
          <p className="lead mt-6 max-w-[48ch]">{g.sub}</p>
        </div>
      </div>
      {lead && (
        <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} data-room="patterns" className="group block bg-[linear-gradient(100deg,#1b1440,#0b0d14_75%)]">
          <span className="shell grid gap-10 py-14 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <span>
              <span className="display block text-4xl underline decoration-transparent decoration-4 underline-offset-8 group-hover:decoration-room md:text-6xl">{lead.meta.title}</span>
              <span className="mt-5 block max-w-[48ch]">{lead.meta.description}</span>
            </span>
            <svg viewBox={`0 0 ${cards.length * 10} 120`} preserveAspectRatio="none" aria-hidden className="h-56 w-full">
              {[...cards]
                .sort((a, b) => (b.worked ?? 0) - (a.worked ?? 0))
                .map((c, i) => (
                  <g key={c.slug} opacity={c.few ? 0.35 : 1}>
                    <rect x={i * 10 + 1.5} y={120 - (c.worked ?? 0) * 150} width={7} height={(c.worked ?? 0) * 150} fill="var(--up)" />
                    <rect x={i * 10} y={120 - (c.chance ?? 0) * 150} width={10} height={1.5} fill="var(--gold)" />
                  </g>
                ))}
            </svg>
          </span>
        </Link>
      )}
      <div className="shell grid gap-x-16 gap-y-16 py-20 lg:grid-cols-[1.6fr_1fr]">
        <ul className="grid gap-x-12 sm:grid-cols-2">
          {guides
            .filter((d) => d !== lead)
            .map((d) => (
              <Row key={d.meta.slug} locale={locale} doc={d.meta} />
            ))}
        </ul>
        <section className="self-start bg-[linear-gradient(160deg,rgb(255_74_104/0.2),transparent_70%)] p-7 lg:sticky lg:top-28">
          <h2 className="part-title">{g.safetyTitle}</h2>
          <ul className="mt-3">
            {listDocs("safety", locale).map((d) => (
              <Row key={d.meta.slug} locale={locale} doc={d.meta} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
function Row({ locale, doc }: { locale: Locale; doc: { slug: string; title: string; description: string } }) {
  return (
    <li className="border-b border-rule">
      <Link href={href(locale, `/academy/guides/${doc.slug}`)} className="group block py-6">
        <span className="display block text-2xl leading-tight underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-room">{doc.title}</span>
        <span className="mt-2 block text-base text-muted">{doc.description}</span>
      </Link>
    </li>
  );
}

/** The long candle and shape tables of the study become a board that works on a phone. */
const isStudyTable = (md: string) => (md.match(/\/academy\/patterns\//g)?.length ?? 0) >= 12;

export function GuideView({ slug, locale }: { slug: string; locale: Locale }) {
  const type: PageType = getDoc("guides", locale, slug) ? "guides" : "safety";
  const doc = getDoc(type, locale, slug);
  if (!doc) notFound();
  const page = getPage(locale, type, slug);
  const { intro, sections } = splitBody(doc.body);
  const m = more[locale];
  const isStudy = slug === "we-tested-45-patterns";
  let tables = 0;
  const w = libraryWords(locale);
  return (
    <article data-room={isStudy ? "patterns" : "academy"}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <div aria-hidden className="read-line" />
      <header className="room-light">
        <div className="shell pb-10 pt-28 md:pt-36">
          <Crumb to={href(locale, "/academy/guides")}>{m.guides}</Crumb>
          <h1 className="lesson-title mt-1 !max-w-[20ch]">{doc.meta.title}</h1>
          <p className="num mt-5 text-muted">
            {m.updated} {shortDate(doc.meta.updated)}
          </p>
        </div>
      </header>
      <div className="shell grid gap-x-16 pb-24 lg:grid-cols-[1fr_17rem]">
        <div className="min-w-0">
          <Mdx source={intro} className="lead-prose" />
          {sections.map((s) => {
            const board = isStudy && isStudyTable(s.md);
            const kind = board && tables++ === 0 ? "candlestick" : "chart";
            // Lines after the table, such as the footnote, stay as text.
            const rest = board ? s.md.split("\n").filter((l) => !l.startsWith("|")).join("\n").trim() : s.md;
            return (
              <section key={s.id} className="mt-14">
                <h2 id={s.id} className="part-title">
                  {s.heading}
                </h2>
                {board && (
                  <div className="mt-6">
                    <StudyBoard rows={patternCards(locale).filter((p) => p.kind === kind)} words={{ ...w, sort: m.sort }} />
                  </div>
                )}
                {rest && <Mdx source={rest} className="mt-4" />}
              </section>
            );
          })}
          <Next locale={locale} type={type} slug={slug} />
          <TrustBox type={type} locale={locale} slug={slug} className="mt-14" />
        </div>
        <nav aria-label={doc.meta.title} className="sticky top-28 self-start max-lg:hidden">
          <ol className="border-l border-rule">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block py-1.5 pl-5 text-base text-muted hover:text-fg">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </article>
  );
}
